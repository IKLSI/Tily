using System.ComponentModel;
using Tily.Core.Agents;
using Tily.Core.Mcp;
using Tily.Core.Terminal;

namespace Tily.Host.Bridge;

public sealed class AgentStateFeed : IDisposable
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(2);
    private const string StateFiles = "*.json";

    private readonly TerminalManager _terminals;
    private readonly Action<IBridgeMessage> _post;
    private readonly AgentStateRepository _states;
    private readonly AgentMonitor _monitor;
    private readonly object _refreshLock = new();
    private DebouncedWatcher? _watcher;
    private Timer? _timer;
    private int _changePending;
    private bool _disposed;
    private IReadOnlyList<PaneAgentModel>? _lastPosted;

    public AgentStateFeed(string dataDirectory, TerminalManager terminals, Action<IBridgeMessage> post)
    {
        _terminals = terminals;
        _post = post;
        _states = new AgentStateRepository(dataDirectory);
        _states.Clear();
        Directory.CreateDirectory(_states.Directory);
        _monitor = new AgentMonitor(_states, new ClaudeSessionRegistry(ClaudeSessionRegistry.DefaultDirectory()));
        Hooks = new ClaudeHooksInstaller(ScriptPath);
        CodexHooks = new CodexHooksInstaller(ScriptPath);
    }

    public string ScriptPath { get; } = McpExecutable.DefaultPath();

    public string StateDirectory => _states.Directory;

    public ClaudeHooksInstaller Hooks { get; }

    public CodexHooksInstaller CodexHooks { get; }

    public IReadOnlySet<string> IdleAgentPanes() =>
        _monitor.Resolve(_terminals.Probes())
            .Where(agent => agent.State is not (AgentState.Working or AgentState.Waiting))
            .Select(agent => agent.PaneId)
            .ToHashSet();

    public AgentsDescriptionModel Describe()
    {
        var status = Hooks.Status();
        var codex = CodexHooks.Status();
        return new AgentsDescriptionModel(
            Script: ScriptPath,
            StateDirectory: StateDirectory,
            SettingsFile: status.SettingsFile,
            HooksInstalled: status.Installed,
            CodexHooksFile: codex.SettingsFile,
            CodexHooksInstalled: codex.Installed);
    }

    public void ChangeHooks(string type)
    {
        _ = type switch
        {
            "agents.installHooks" => Hooks.Install(),
            "agents.removeHooks" => Hooks.Remove(),
            "agents.installCodexHooks" => CodexHooks.Install(),
            "agents.removeCodexHooks" => CodexHooks.Remove(),
            _ => throw new InvalidOperationException($"Message d’agents inconnu : {type}.")
        };
    }

    public void Start()
    {
        _timer = new Timer(_ => Refresh(), null, PollInterval, PollInterval);
        _watcher = new DebouncedWatcher(
            _states.Directory,
            StateFiles,
            NotifyFilters.LastWrite | NotifyFilters.FileName,
            WatcherChangeTypes.Changed | WatcherChangeTypes.Created | WatcherChangeTypes.Deleted,
            Refresh);
    }

    public void Forget(string paneId) => _states.Delete(paneId);

    private void ScheduleSoon()
    {
        if (Interlocked.Exchange(ref _changePending, 1) == 0)
        {
            _timer?.Change(DebouncedWatcher.ChangeDelay, PollInterval);
        }
    }

    private void Refresh()
    {
        if (!Monitor.TryEnter(_refreshLock))
        {
            ScheduleSoon();
            return;
        }

        try
        {
            Interlocked.Exchange(ref _changePending, 0);
            if (_disposed)
            {
                return;
            }

            var agents = _monitor.Resolve(_terminals.Probes());
            if (_lastPosted is not null && agents.SequenceEqual(_lastPosted))
            {
                return;
            }

            _lastPosted = agents;
            _post(new AgentStatesMessage(agents));
        }
        catch (Exception exception) when (exception is Win32Exception or IOException or UnauthorizedAccessException or InvalidOperationException)
        {
        }
        finally
        {
            Monitor.Exit(_refreshLock);
        }
    }

    public void Dispose()
    {
        _watcher?.Dispose();
        _timer?.Dispose();
        lock (_refreshLock)
        {
            _disposed = true;
        }
    }
}
