using System.Text.Json;
using Tily.Core.Agents;
using Tily.Core.Context;
using Tily.Core.Projects;
using Tily.Core.Session;
using Tily.Core.Settings;
using Tily.Core.Shortcuts;
using Tily.Core.StatusLog;
using Tily.Core.Terminal;

namespace Tily.Host.Bridge;

public sealed class HostBridge : IDisposable
{
    public static readonly JsonSerializerOptions JsonOptions = new(SessionRepository.JsonOptions) { WriteIndented = false };

    public const string UnreadableMessage = "Message du pont illisible.";

    private const string AttentionDone = "done";
    private static readonly string ApplicationVersion = typeof(HostBridge).Assembly.GetName().Version?.ToString(3) ?? string.Empty;
    private const string ShellIntegrationFolder = "shell-integration";
    private static readonly TimeSpan WriteDrainTimeout = TimeSpan.FromSeconds(4);

    private readonly HostLoop _loop;
    private readonly Action<string> _send;
    private readonly SettingsFeed _settings;
    private readonly SessionFeed _session;
    private readonly WindowCloseFeed _windowClose;
    private readonly TerminalManager _terminals;
    private readonly TerminalFeed _terminalFeed;
    private readonly AgentStateFeed _agents;
    private readonly ActivityFeed _activity;
    private readonly AttentionNotifier _notifier;
    private readonly FileExplorerFeed _files;
    private readonly FilePreviewFeed _preview;
    private readonly PreviewRequestFeed _previewRequests;
    private readonly GitFeed _git;
    private readonly ForgeFeed _forge;
    private readonly WorktreeFeed _worktrees;
    private readonly CloneFeed _clones;
    private readonly UpdateFeed _updates;
    private readonly McpFeed _mcp;
    private readonly BrowserFeed _browsers;
    private readonly AppearanceFeed _appearance;
    private readonly BackgroundQueue _writes;
    private readonly BackgroundQueue _queries;

    public HostBridge(HostLoop loop, string dataDirectory, Action<string> send, Action<ReadOnlySpan<byte>> sendUtf8Line)
    {
        _loop = loop;
        _send = send;
        _writes = new BackgroundQueue(PostBackgroundError);
        _queries = new BackgroundQueue(PostBackgroundError);
        _settings = new SettingsFeed(loop, dataDirectory, DescribeAgents, DescribeMcp, ApplySettings, Post, PostNow);
        _appearance = new AppearanceFeed(_settings, Post, PostBackgroundError);
        _session = new SessionFeed(dataDirectory, ApplicationVersion, _settings, _appearance, _writes, Post);
        _terminals = new TerminalManager(integrationDirectory: Path.Combine(dataDirectory, ShellIntegrationFolder));
        _windowClose = new WindowCloseFeed(loop, _terminals, PostNow);
        _agents = new AgentStateFeed(dataDirectory, _terminals, Post);
        _terminals.IdleAgentPanes = _agents.IdleAgentPanes;
        _activity = new ActivityFeed(_terminals, Post);
        _notifier = new AttentionNotifier(PostNow);
        _files = new FileExplorerFeed(() => _settings.Current.Editor, Post, PostBackgroundError);
        _preview = new FilePreviewFeed(() => _settings.Current.Editor, Post, PostBackgroundError);
        _previewRequests = new PreviewRequestFeed(dataDirectory, Post);
        _git = new GitFeed(Post, () => _settings.Current.Git.AutoFetch, PostBackgroundError);
        _forge = new ForgeFeed(Post, () => _settings.Current.Worktrees.DefaultBase, _git.RefreshSoon, PostBackgroundError);
        _worktrees = new WorktreeFeed(Post, () => _settings.Current, _settings.RememberWorktreeFolder, _git.RefreshSoon, PostBackgroundError, dataDirectory);
        _clones = new CloneFeed(Post, () => _settings.Current, PostBackgroundError);
        _updates = new UpdateFeed(Post, ApplicationVersion, dataDirectory);
        _mcp = new McpFeed(dataDirectory, _terminals.PaneOwnsProcess, Post, PostBackgroundError);
        _browsers = new BrowserFeed(loop, Post, PostNow, () => ShortcutRules.InterceptedChords(_settings.Current.Shortcuts));
        _settings.ApplyCurrent();
        _terminalFeed = new TerminalFeed(loop, _terminals, _agents.Forget, _queries, Post, PostNow, new TerminalOutputWriter(JsonOptions.Encoder, sendUtf8Line));
    }

    public void Start()
    {
        _agents.Start();
        _mcp.Start();
    }

    public void Receive(string json)
    {
        if (json.StartsWith(BrowserFeed.Prefix, StringComparison.Ordinal) || json.StartsWith(BrowserFeed.DriverPrefix, StringComparison.Ordinal))
        {
            _browsers.Receive(json);
        }
        else if (json.StartsWith(SessionFeed.TextSavePrefix, StringComparison.Ordinal))
        {
            _session.ReceiveText(json);
        }
        else if (json.StartsWith(SessionFeed.SessionSavePrefix, StringComparison.Ordinal))
        {
            _session.ReceiveSession(json);
        }
        else
        {
            Handle(json);
        }
    }

    private void Handle(string json)
    {
        BridgeCommandModel? command;
        try
        {
            command = JsonSerializer.Deserialize<BridgeCommandModel>(json, JsonOptions);
        }
        catch (JsonException)
        {
            Post(BridgeError.Of(UnreadableMessage));
            return;
        }

        if (command is null)
        {
            return;
        }

        try
        {
            Dispatch(command, json);
        }
        catch (Exception exception)
        {
            Post(BridgeError.Of(UserErrorMessage.Of(exception), FailedTerminalPane(command)));
        }
    }

    private void Dispatch(BridgeCommandModel command, string json)
    {
        switch (command.Type)
        {
            case "app.ready":
                _windowClose.MarkWebReady();
                _session.SendHello();
                _updates.PostState();
                _mcp.MarkReady();
                break;
            case "session.save":
                _session.ReceiveSession(json);
                break;
            case "text.save":
                _session.ReceiveText(json);
                break;
            case "settings.get":
            case "settings.save":
            case "settings.export":
            case "settings.import":
            case "appearance.fontSize":
                _settings.Handle(command);
                break;
            case var type when type.StartsWith("appearance.", StringComparison.Ordinal):
                _appearance.Handle(command);
                break;
            case "activity.watch":
                _activity.Handle(command);
                break;
            case var type when type.StartsWith("attention.", StringComparison.Ordinal) || type.StartsWith("agents.", StringComparison.Ordinal) || type.StartsWith("mcp.", StringComparison.Ordinal):
                DispatchAgents(command);
                break;
            case var type when type.StartsWith(TerminalFeed.Prefix, StringComparison.Ordinal):
                _terminalFeed.Handle(command);
                break;
            case "window.close":
            case "window.closeCancel":
                _windowClose.Handle(command);
                break;
            case var type when type.StartsWith("host.", StringComparison.Ordinal):
                DispatchShell(command);
                break;
            default:
                DispatchProjects(command);
                break;
        }
    }

    private void DispatchProjects(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "projects.list":
                ListProjects(_settings.Current);
                break;
            case "context.query":
                QueryContext(command.RequirePane(), command.RequirePath());
                break;
            case "context.open":
                OpenFolder(command.RequirePath(), command.Target);
                break;
            case var type when type.StartsWith("files.", StringComparison.Ordinal):
                _files.Handle(command);
                break;
            case var type when type.StartsWith("preview.", StringComparison.Ordinal):
                _preview.Handle(command);
                break;
            case var type when type.StartsWith("git.", StringComparison.Ordinal):
                _git.Handle(command);
                break;
            case var type when type.StartsWith("forge.", StringComparison.Ordinal):
                _forge.Handle(command);
                break;
            case "projects.repositories":
            case "projects.rememberRepository":
            case var type when type.StartsWith("worktrees.", StringComparison.Ordinal):
                _worktrees.Handle(command);
                break;
            case var type when type.StartsWith("clone.", StringComparison.Ordinal):
                _clones.Handle(command);
                break;
            case var type when type.StartsWith("update.", StringComparison.Ordinal):
                _updates.Handle(command);
                break;
            case "link.open":
                LocalActions.OpenLink(command.Url ?? throw new InvalidOperationException("Lien manquant."));
                break;
            default:
                PostUnknown(command);
                break;
        }
    }

    private void DispatchAgents(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "attention.raise":
                RaiseAttention(command.RequirePane(), command);
                break;
            case "attention.flash":
                _notifier.FlashWhenInactive(_settings.Current.Notifications);
                break;
            case "attention.test":
                TestAttention(command.RequirePane(), command);
                break;
            case "agents.installHooks":
                ChangeClaudeConfiguration(() => _agents.Hooks.Install());
                break;
            case "agents.removeHooks":
                ChangeClaudeConfiguration(() => _agents.Hooks.Remove());
                break;
            case "mcp.install":
                ChangeClaudeConfiguration(_mcp.Install);
                break;
            case "mcp.remove":
                ChangeClaudeConfiguration(_mcp.Remove);
                break;
            case "mcp.response":
                _mcp.Receive(command);
                break;
            default:
                PostUnknown(command);
                break;
        }
    }

    private void DispatchShell(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "host.closeRequested":
                _windowClose.Handle(command);
                break;
            case "host.active":
                _notifier.WindowActive = command.Active;
                break;
            case "host.notificationClicked":
                PostNow(new { type = "agent.join", pane = command.RequirePane() });
                break;
            case "host.resource":
                _preview.Resolve(command.Id ?? throw new InvalidOperationException("Identifiant de ressource manquant."), command.Url ?? string.Empty);
                break;
            case "host.previewNavigate":
                _preview.FollowFromPage(command.Url ?? string.Empty);
                break;
            default:
                PostUnknown(command);
                break;
        }
    }

    private void PostUnknown(BridgeCommandModel command) =>
        Post(BridgeError.Of($"Commande inconnue : {command.Type}", FailedTerminalPane(command)));

    private void RaiseAttention(string paneId, BridgeCommandModel command)
    {
        var settings = _settings.Current.Notifications;
        var done = command.Kind == AttentionDone;
        if (done && !settings.NotifyDone)
        {
            return;
        }

        Notify(paneId, [command.Title ?? "Tily", command.Body], done ? settings.DoneSound : settings.Sound, settings, done);
    }

    private void TestAttention(string paneId, BridgeCommandModel command)
    {
        var settings = (command.Notifications?.Deserialize<NotificationSettingsModel>(JsonOptions) ?? _settings.Current.Notifications).Normalized();
        string?[] lines = command.Kind == AttentionDone
            ? ["Tily › Test", "Terminé"]
            : ["Tily › Test", "Autorisation : Bash"];
        Notify(paneId, lines, command.Kind == AttentionDone ? settings.DoneSound : settings.Sound, settings, true);
    }

    private void Notify(string paneId, IEnumerable<string?> lines, string sound, NotificationSettingsModel settings, bool force)
    {
        try
        {
            _notifier.Notify(paneId, lines, sound, settings, force);
        }
        catch (Exception exception)
        {
            Post(BridgeError.Of(UserErrorMessage.Of(exception)));
        }
    }

    private void ApplySettings(SettingsModel settings)
    {
        _session.UsePersistence(settings.Persistence);
        _terminals.UpdatePaths(_settings.ShellPaths);
        _terminals.UpdateSettings(settings.Terminal);
        _updates.Configure(settings.Updates.AutoCheck);
        _ = _browsers.UpdateShortcutsAsync();
        _appearance.Refresh();
    }

    private object DescribeAgents() => _agents.Describe();

    private object DescribeMcp() => _mcp.Describe();

    private void ListProjects(SettingsModel settings)
    {
        var root = settings.ProjectsRoot;
        var worktreeFolder = settings.Worktrees.FolderFor(root);
        var projectFolders = settings.WorktreeFolders;
        _queries.Enqueue(() =>
        {
            var projects = ProjectCatalog.List(root, worktreeFolder, projectFolders);
            Post(new { type = "projects.listed", root = projects.Root, projects = projects.Projects, error = projects.Error });
        });
    }

    private void QueryContext(string paneId, string path) =>
        _queries.Enqueue(() => Post(new { type = "context.result", pane = paneId, path, git = GitContext.Resolve(path) }));

    private void ChangeClaudeConfiguration(Action change) => _queries.Enqueue(() =>
    {
        change();
        _settings.PostResult(false);
    });

    private void PostBackgroundError(Exception exception) => Post(BridgeError.Of(UserErrorMessage.Of(exception)));

    private void OpenFolder(string path, string? target)
    {
        switch (target)
        {
            case "editor":
                LocalActions.OpenInEditor(path, _settings.Current.Editor);
                break;
            case "explorer":
                LocalActions.OpenInExplorer(path);
                break;
            default:
                throw new InvalidOperationException($"Cible d’ouverture inconnue : {target}");
        }
    }

    private static string? FailedTerminalPane(BridgeCommandModel command) =>
        command.Type is { } type && type.StartsWith(TerminalFeed.Prefix, StringComparison.Ordinal) ? command.Pane : null;

    private void Post(object message)
    {
        var json = JsonSerializer.Serialize(message, JsonOptions);
        _loop.TryEnqueue(() => _send(json));
    }

    private void PostNow(object message) => _send(JsonSerializer.Serialize(message, JsonOptions));

    public void Dispose()
    {
        _updates.LaunchPendingInstaller();
        _agents.Dispose();
        _activity.Dispose();
        _terminalFeed.Dispose();
        var terminalsClosed = Task.Run(_terminals.Dispose);
        _writes.Drain(WriteDrainTimeout);
        _files.Dispose();
        _preview.Dispose();
        _previewRequests.Dispose();
        _mcp.Dispose();
        _browsers.Dispose();
        _git.Dispose();
        terminalsClosed.GetAwaiter().GetResult();
        _updates.Dispose();
    }
}
