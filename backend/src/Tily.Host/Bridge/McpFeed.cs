using System.Collections.Concurrent;
using Tily.Core.Context;
using Tily.Core.Mcp;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

public sealed class McpFeed : IDisposable
{
    private static readonly TimeSpan AnswerTimeout = TimeSpan.FromSeconds(10);
    private const string Starting = "Tily démarre encore : réessayez dans un instant.";
    private const string MissingPane = "Demande MCP refusée : le pane d’origine est manquant.";

    private readonly string _pipeName;
    private readonly Func<string, int, bool> _paneOwnsProcess;
    private readonly Action<IBridgeMessage> _post;
    private readonly Action<Exception> _fail;
    private readonly ConcurrentDictionary<string, TaskCompletionSource<McpPipeResponseModel>> _pending = new();
    private readonly object _serverLock = new();
    private McpPipeServer? _server;
    private ClaudeMcpStatusModel? _status;
    private string? _error;
    private volatile bool _ready;

    public McpFeed(string dataDirectory, Func<string, int, bool> paneOwnsProcess, Action<IBridgeMessage> post, Action<Exception> fail)
    {
        _pipeName = McpEndpoint.PipeName(dataDirectory);
        _paneOwnsProcess = paneOwnsProcess;
        _post = post;
        _fail = fail;
        Installer = ClaudeMcpInstaller.Default();
    }

    public ClaudeMcpInstaller Installer { get; }

    public void Start() => Task.Run(() =>
    {
        try
        {
            Apply(Installer.Status());
        }
        catch (Exception exception) when (exception is InvalidOperationException or IOException or UnauthorizedAccessException)
        {
            lock (_serverLock)
            {
                _error = UserErrorMessage.Of(exception);
            }

            _fail(exception);
        }
    });

    public void MarkReady() => _ready = true;

    public void Install() => Apply(Installer.Install());

    public void Remove() => Apply(Installer.Remove());

    public McpDescriptionModel Describe()
    {
        lock (_serverLock)
        {
            return new McpDescriptionModel(
                ConfigFile: Installer.ConfigFile,
                Executable: Installer.ExecutablePath,
                Available: File.Exists(Installer.ExecutablePath),
                Installed: _status?.Installed ?? false,
                Command: _status?.Command,
                Listening: _server is not null,
                Error: _error);
        }
    }

    public void Receive(BridgeCommandModel command)
    {
        if (command.Type != "mcp.response" || command.Id is not { } id || !_pending.TryRemove(id, out var answer))
        {
            return;
        }

        answer.TrySetResult(command.Error is { } error
            ? McpPipeResponseModel.Failure(error)
            : command.Result is { } result ? McpPipeResponseModel.Success(result) : McpPipeResponseModel.Failure(McpPipe.UnreadableAnswer));
    }

    private void Apply(ClaudeMcpStatusModel status)
    {
        lock (_serverLock)
        {
            _status = status;
            if (status.Installed && _server is null)
            {
                var server = new McpPipeServer(_pipeName, HandleAsync);
                try
                {
                    server.Start();
                    _server = server;
                    _error = null;
                }
                catch (InvalidOperationException exception)
                {
                    server.Dispose();
                    _error = UserErrorMessage.Of(exception);
                }
            }
            else if (!status.Installed && _server is not null)
            {
                _server.Dispose();
                _server = null;
                _error = null;
            }
        }
    }

    private async Task<McpPipeResponseModel> HandleAsync(McpPipeRequestModel request, CancellationToken token)
    {
        if (!_ready)
        {
            return McpPipeResponseModel.Failure(Starting);
        }

        if (request.Pane is not { } pane)
        {
            return McpPipeResponseModel.Failure(MissingPane);
        }

        if (request.PeerProcessId is not { } processId || !_paneOwnsProcess(pane, processId))
        {
            return McpPipeResponseModel.Failure($"Demande MCP refusée : Tily n’a pas pu vérifier qu’elle vient d’un processus du pane « {pane} ».");
        }

        var id = Guid.NewGuid().ToString("N");
        var answer = new TaskCompletionSource<McpPipeResponseModel>(TaskCreationOptions.RunContinuationsAsynchronously);
        _pending[id] = answer;
        McpPipeResponseModel response;
        try
        {
            _post(new McpRequestMessage(Id: id, Tool: request.Tool, Pane: request.Pane, Arguments: request.Arguments));
            response = await answer.Task.WaitAsync(AnswerTimeoutOf(request), token);
        }
        catch (TimeoutException)
        {
            return McpPipeResponseModel.Failure($"Tily n’a pas répondu à temps à la demande « {request.Tool} ».");
        }
        finally
        {
            _pending.TryRemove(id, out _);
        }

        return request.Tool == McpLayout.Tool && response.Result is { } layout
            ? McpPipeResponseModel.Success(McpLayout.WithBranches(layout, GitContext.Resolve))
            : response;
    }

    private static TimeSpan AnswerTimeoutOf(McpPipeRequestModel request) => request.Tool switch
    {
        McpWaitFor.Tool => McpWaitFor.AnswerTimeout(request.Arguments),
        var tool when McpActions.MayAskConsent(tool) || McpBrowser.MayAskConsent(tool) => McpActions.ConsentAnswerTimeout,
        var tool when McpWorktrees.IsLongOperation(tool) => McpWorktrees.OperationAnswerTimeout,
        var tool when McpBrowser.IsLong(tool) => McpBrowser.AnswerTimeout,
        _ => AnswerTimeout
    };

    public void Dispose()
    {
        lock (_serverLock)
        {
            _server?.Dispose();
            _server = null;
        }

        foreach (var answer in _pending.Values)
        {
            answer.TrySetResult(McpPipeResponseModel.Failure(McpPipe.NoAnswer));
        }
    }
}
