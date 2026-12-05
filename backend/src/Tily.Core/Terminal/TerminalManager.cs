using System.Collections.Concurrent;
using System.Text;
using Tily.Core.Agents;
using Tily.Core.Context;
using Tily.Core.Shell;

namespace Tily.Core.Terminal;

public sealed class TerminalManager : IDisposable
{
    private readonly ConcurrentDictionary<string, TerminalSession> _sessions = new();
    private static readonly TimeSpan ShutdownTimeout = TimeSpan.FromSeconds(3);
    private readonly string _integrationDirectory;
    private ShellPathsModel _paths;
    private TerminalSettingsModel _terminalSettings = TerminalSettingsModel.Default;
    private int _integrationPrepared;

    public TerminalManager(ShellPathsModel? paths = null, string? integrationDirectory = null)
    {
        _paths = paths ?? ShellPathsModel.Empty;
        _integrationDirectory = integrationDirectory ?? Path.Combine(Path.GetTempPath(), "tily-shell-integration");
    }

    public void UpdatePaths(ShellPathsModel paths) => _paths = paths;

    public void UpdateSettings(TerminalSettingsModel settings) => _terminalSettings = settings;

    public Func<IReadOnlySet<string>>? IdleAgentPanes { get; set; }

    public event Action<string, ReadOnlyMemory<byte>>? OutputReceived;
    public event Action<string, string>? CurrentDirectoryChanged;
    public event Action<string, string>? DevServerDetected;
    public event Action<string, uint>? Exited;

    public TerminalSession Start(string paneId, string shellId, string workingDirectory, int columns, int rows, string? initialCommand = null)
    {
        Stop(paneId);
        shellId = ShellCatalog.IsKnown(shellId) ? shellId : ShellCatalog.DefaultShellId;
        var profile = ShellCatalog.Resolve(shellId, _paths);
        var directory = Directory.Exists(workingDirectory) ? workingDirectory : Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        PrepareIntegration();
        var launch = ShellIntegration.Launch(profile, _integrationDirectory);
        var session = new TerminalSession(new TerminalSessionOptions
        {
            PaneId = paneId,
            Executable = launch.Executable,
            Arguments = launch.Arguments,
            ExtraEnvironment = MergeEnvironment(launch.Environment, _terminalSettings),
            WorkingDirectory = directory,
            Columns = Math.Max(columns, 20),
            Rows = Math.Max(rows, 5)
        });
        session.OutputReceived += data => OutputReceived?.Invoke(paneId, data);
        session.CurrentDirectoryChanged += path => CurrentDirectoryChanged?.Invoke(paneId, path);
        session.DevServerDetected += url => DevServerDetected?.Invoke(paneId, url);
        session.Exited += code =>
        {
            if (_sessions.TryGetValue(paneId, out var current) && ReferenceEquals(current, session))
            {
                Exited?.Invoke(paneId, code);
            }
        };
        _sessions[paneId] = session;
        if (!string.IsNullOrWhiteSpace(initialCommand))
        {
            RunWhenReady(session, shellId, initialCommand);
        }

        return session;
    }

    public static IReadOnlyDictionary<string, string> MergeEnvironment(IEnumerable<KeyValuePair<string, string>> launchEnvironment, TerminalSettingsModel settings)
    {
        var environment = new Dictionary<string, string>(launchEnvironment);
        if (settings.NonPersistentBuildServers)
        {
            foreach (var pair in settings.BuildEnvironment())
            {
                environment[pair.Key] = pair.Value;
            }
        }

        return environment;
    }

    private void PrepareIntegration()
    {
        if (Volatile.Read(ref _integrationPrepared) == 1)
        {
            return;
        }

        try
        {
            ShellIntegration.Prepare(_integrationDirectory);
            Volatile.Write(ref _integrationPrepared, 1);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            throw new InvalidOperationException($"Impossible d’écrire l’intégration du shell dans {_integrationDirectory} : {exception.Message}", exception);
        }
    }

    private static void RunWhenReady(TerminalSession session, string shellId, string command)
    {
        var input = Encoding.UTF8.GetBytes(command.ReplaceLineEndings(" ").Trim() + "\r");
        if (!ShellCatalog.ReportsCurrentDirectory(shellId))
        {
            session.Write(input);
            return;
        }

        var pending = 1;
        session.CurrentDirectoryChanged += _ =>
        {
            if (Interlocked.Exchange(ref pending, 0) == 1)
            {
                session.Write(input);
            }
        };
    }

    public IReadOnlyList<MissingDirectoryModel> MissingDirectories() =>
        _sessions.Values
            .Where(session => !session.HasExited && session.CurrentDirectory is not null && !Directory.Exists(session.CurrentDirectory))
            .Select(session => new MissingDirectoryModel(session.PaneId, session.CurrentDirectory!, PathFallback.NearestExisting(session.CurrentDirectory!)))
            .ToList();

    public IReadOnlyList<PaneActivityModel> Activity() => Activity(_sessions.Keys.ToList());

    public IReadOnlyList<PaneActivityModel> Activity(IEnumerable<string> paneIds)
    {
        var activity = new List<PaneActivityModel>();
        var sessions = new List<TerminalSession>();
        foreach (var paneId in paneIds)
        {
            if (_sessions.TryGetValue(paneId, out var session))
            {
                sessions.Add(session);
            }
        }

        if (sessions.Count == 0)
        {
            return activity;
        }

        var snapshot = ProcessTree.Snapshot();
        var index = new ProcessSnapshotIndex(snapshot);
        foreach (var session in sessions)
        {
            var processes = session.ActiveProcessNames(snapshot, index);
            if (processes.Count > 0)
            {
                activity.Add(new PaneActivityModel(session.PaneId, processes));
            }
        }

        if (activity.Count > 0 && IdleAgentPanes is not null)
        {
            var idle = IdleAgentPanes();
            activity.RemoveAll(entry => idle.Contains(entry.PaneId));
        }

        return activity;
    }

    public IReadOnlyList<PaneProbeModel> Probes()
    {
        var sessions = _sessions.Values.Where(session => !session.HasExited).ToList();
        if (sessions.Count == 0)
        {
            return [];
        }

        var snapshot = ProcessTree.Snapshot();
        var index = new ProcessSnapshotIndex(snapshot);
        return sessions.Select(session => Probe(session, snapshot, index)).ToList();
    }

    private static PaneProbeModel Probe(TerminalSession session, IReadOnlyList<ProcessEntryModel> snapshot, ProcessSnapshotIndex index)
    {
        var processes = session.ActiveProcesses(snapshot, index);
        return new PaneProbeModel(session.PaneId, session.StartedAtUtc, TerminalSession.NamesOf(processes), processes.Select(process => process.Id).ToList());
    }

    public IReadOnlyDictionary<string, IReadOnlyList<int>> PaneProcessIds(IReadOnlyList<ProcessEntryModel> snapshot)
    {
        var index = new ProcessSnapshotIndex(snapshot);
        return _sessions.Values
            .Where(session => !session.HasExited)
            .ToDictionary(session => session.PaneId, session => (IReadOnlyList<int>)[session.ProcessId, .. session.Members(index).Select(entry => entry.Id)]);
    }

    public bool PaneOwnsProcess(string paneId, int processId) =>
        _sessions.TryGetValue(paneId, out var session) && session.Contains(processId);

    public TerminalSession Require(string paneId) =>
        _sessions.TryGetValue(paneId, out var session) ? session : throw new InvalidOperationException($"Aucun terminal pour le pane {paneId}.");

    public void Stop(string paneId)
    {
        if (_sessions.TryRemove(paneId, out var session))
        {
            session.Dispose();
        }
    }

    public void Dispose()
    {
        var closing = new List<Task>();
        foreach (var paneId in _sessions.Keys.ToList())
        {
            if (_sessions.TryRemove(paneId, out var session))
            {
                closing.Add(session.BeginClose());
            }
        }

        Task.WaitAll(closing.ToArray(), ShutdownTimeout);
    }
}
