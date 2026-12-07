using Tily.Core.Git;
using Tily.Core.Settings;
using Tily.Core.StatusLog;
using Tily.Core.Worktrees;

namespace Tily.Host.Bridge;

public sealed class WorktreeFeed
{
    private const string CreateOperation = "create";
    private const string RemoveOperation = "remove";
    private const string MissingFolder = "Dossier manquant.";
    private const string MissingProject = "Projet manquant.";

    private readonly Action<object> _post;
    private readonly Func<SettingsModel> _settings;
    private readonly Action<string, string> _rememberFolder;
    private readonly Action _changed;
    private readonly GitRunner _runner = new();
    private readonly WorktreeDatabase _database = new();
    private readonly WorktreeProjectsRepository _projects;
    private readonly BackgroundQueue _plans;
    private readonly BackgroundQueue _operations;
    private readonly BackgroundQueue _purges;

    public WorktreeFeed(Action<object> post, Func<SettingsModel> settings, Action<string, string> rememberFolder, Action changed, Action<Exception> onError, string dataDirectory)
    {
        _post = post;
        _projects = new WorktreeProjectsRepository(dataDirectory);
        _settings = settings;
        _rememberFolder = rememberFolder;
        _changed = changed;
        _plans = new BackgroundQueue(onError);
        _operations = new BackgroundQueue(onError);
        _purges = new BackgroundQueue(onError);
    }

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "worktrees.sources":
                _plans.Enqueue(() => Sources(command));
                break;
            case "projects.repositories":
                _plans.Enqueue(() => ProjectRepositories(command));
                break;
            case "projects.rememberRepository":
                _plans.Enqueue(() => RememberRepository(command));
                break;
            case "worktrees.plan":
                _plans.Enqueue(() => Plan(command));
                break;
            case "worktrees.list":
                _plans.Enqueue(() => List(command));
                break;
            case "worktrees.create":
                _operations.Enqueue(() => Create(command));
                break;
            case "worktrees.remove":
                _operations.Enqueue(() => Remove(command));
                break;
            default:
                throw command.Unknown();
        }
    }

    private void Sources(BridgeCommandModel command) =>
        FindSources(command, "worktrees.sourcesFound", command.Project ?? command.Path, command.Project is not null, MissingFolder);

    private void ProjectRepositories(BridgeCommandModel command) =>
        FindSources(command, "projects.repositoriesFound", command.Project, true, MissingProject);

    private void FindSources(BridgeCommandModel command, string type, string? path, bool fromProject, string missing) =>
        BridgeReply.Post(
            _post,
            () => new { type, request = command.Request, sources = ResolveSources(path ?? throw new InvalidOperationException(missing), fromProject) },
            error => new { type, request = command.Request, error },
            IsAnswerable);

    private WorktreeSourcesModel ResolveSources(string path, bool fromProject)
    {
        var settings = _settings();
        return WorktreeSources.Resolve(_runner, path, fromProject, settings.ProjectsRoot, settings.Worktrees.FolderFor(settings.ProjectsRoot), _projects.RepositoryOf);
    }

    private static bool IsAnswerable(Exception exception) =>
        exception is InvalidOperationException or ArgumentException or GitCommandException or IOException or UnauthorizedAccessException;

    private void RememberRepository(BridgeCommandModel command)
    {
        var project = command.Project ?? throw new InvalidOperationException(MissingProject);
        var repository = command.Repository ?? throw new InvalidOperationException("Dépôt manquant.");
        if (GitRepository.Locate(_runner, repository) is null)
        {
            throw new InvalidOperationException($"Aucun dépôt Git dans {repository} : dépôt par défaut non enregistré.");
        }

        _projects.SaveRepository(project, repository);
        _post(new { type = "projects.repositoryRemembered", project = WorktreeLister.NormalizePath(project), repository = WorktreeLister.NormalizePath(repository) });
    }

    private void Plan(BridgeCommandModel command) =>
        BridgeReply.Post(
            _post,
            () => new { type = "worktrees.planned", request = command.Request, plan = PlanOf(command) },
            error => new { type = "worktrees.planned", request = command.Request, plan = new WorktreePlanModel(command.Repository ?? string.Empty, command.Project ?? string.Empty, null, null, null, [], [], error) },
            IsAnswerable);

    private WorktreePlanModel PlanOf(BridgeCommandModel command)
    {
        var settings = _settings();
        return WorktreeCreator.Plan(_runner, RequestOf(command, settings), settings.Worktrees, settings.ProjectsRoot)
            with { DefaultFolder = settings.WorktreeFolderOf(command.Project) ?? settings.Worktrees.FolderFor(settings.ProjectsRoot) };
    }

    private void List(BridgeCommandModel command)
    {
        var path = command.Path ?? throw new InvalidOperationException(MissingFolder);
        BridgeReply.Post(
            _post,
            () => Listed(command.Request, path),
            error => new { type = "worktrees.listed", request = command.Request, error },
            exception => exception is GitCommandException or IOException or UnauthorizedAccessException);
    }

    private object Listed(int request, string path)
    {
        var location = GitRepository.Locate(_runner, path);
        return location is null
            ? new { type = "worktrees.listed", request, error = $"Aucun dépôt Git dans {path}." }
            : new { type = "worktrees.listed", request, root = location.Root, worktrees = WorktreeLister.List(new GitRepository(_runner, location)) };
    }

    private void Create(BridgeCommandModel command)
    {
        var settings = _settings();
        var request = command.Request;
        Run(CreateOperation, request, () =>
        {
            var claude = ClaudeLaunchCommand.For(command.Claude, command.ClaudePrompt);
            var creation = WorktreeCreator.Create(_runner, RequestOf(command, settings), settings.Worktrees, settings.ProjectsRoot, message => Progress(CreateOperation, request, message));
            if (command.RememberFolder && command.Project is { } project)
            {
                _rememberFolder(project, Path.GetDirectoryName(creation.Path) ?? creation.Path);
            }

            Progress(CreateOperation, request, "Randomisation des ports…");
            var ports = Ports(creation.Path);
            var install = WorktreeCreator.InstallCommandFor(creation.Path, command.Install);
            _post(new { type = "worktrees.created", request, path = creation.Path, name = creation.Name, branch = creation.Branch, install, claude });
            _changed();
            List<WorktreeStepModel> steps = [.. creation.Steps, ports];
            if (command.Remember)
            {
                steps.Add(Remember(command.Project, creation.MainRoot));
            }

            if (command.Database)
            {
                Progress(CreateOperation, request, "Réplication de la base…");
                steps.Add(_database.Replicate(creation.Path, creation.Branch, creation.Project));
            }

            var summary = steps.Where(step => step.Status == WorktreeStepStatus.Ok && step.Step is WorktreeSteps.Ports or WorktreeSteps.Database).Select(step => step.Message);
            return (string.Join(' ', new[] { $"Worktree « {creation.Name} » créé." }.Concat(summary)), steps);
        });
    }

    private void Remove(BridgeCommandModel command) =>
        Run(RemoveOperation, command.Request, () =>
        {
            var removal = new WorktreeRemover(_runner, _database).Remove(command.Path ?? string.Empty, command.KeepBranch, command.DropDatabase, command.Confirmed, message => Progress(RemoveOperation, command.Request, message));
            _purges.Enqueue(() => Purge(removal.Trash));
            _changed();
            return ($"Worktree « {Path.GetFileName(removal.Path)} » supprimé.", removal.Steps);
        });

    private void Purge(string trash)
    {
        var purge = WorktreeTrash.Purge(trash, step => _post(new { type = "worktrees.purging", name = step.Name, files = step.Files, elapsedMs = (long)step.Elapsed.TotalMilliseconds }));
        if (purge.Names.Count > 0)
        {
            _post(new { type = "worktrees.purged", names = purge.Names, files = purge.Files, elapsedMs = (long)purge.Elapsed.TotalMilliseconds, remaining = purge.Remaining });
        }
    }

    private void Run(string operation, int request, Func<(string Message, IReadOnlyList<WorktreeStepModel> Steps)> action)
    {
        try
        {
            var (message, steps) = action();
            var warnings = steps.Where(step => step.Status != WorktreeStepStatus.Ok).Select(step => step.Message).ToList();
            _post(new { type = "worktrees.done", request, operation, message, warnings });
        }
        catch (Exception exception)
        {
            _post(new { type = "worktrees.failed", request, operation, step = (exception as WorktreeException)?.Step ?? WorktreeSteps.Verification, message = UserErrorMessage.Of(exception), output = BridgeReply.OutputOf(exception) });
        }
    }

    private static WorktreeStepModel Ports(string path)
    {
        try
        {
            var result = new PortRandomizer().Randomize(path);
            var unavailable = result.Unavailable.Count > 0 ? $" Aucun port libre pour : {string.Join(", ", result.Unavailable)}." : string.Empty;
            return result.Unavailable.Count > 0
                ? WorktreeSteps.Warning(WorktreeSteps.Ports, PortRandomizer.Describe(result) + unavailable)
                : WorktreeSteps.Ok(WorktreeSteps.Ports, PortRandomizer.Describe(result));
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            return WorktreeSteps.Warning(WorktreeSteps.Ports, $"Randomisation des ports ignorée : {UserErrorMessage.Of(exception)}");
        }
    }

    private WorktreeStepModel Remember(string? project, string repository)
    {
        try
        {
            _projects.SaveRepository(project ?? string.Empty, repository);
            return WorktreeSteps.Ok(WorktreeSteps.Repository, $"Dépôt par défaut du projet : {repository}");
        }
        catch (Exception exception) when (exception is InvalidOperationException or IOException or UnauthorizedAccessException)
        {
            return WorktreeSteps.Warning(WorktreeSteps.Repository, $"Dépôt par défaut non enregistré : {UserErrorMessage.Of(exception)}");
        }
    }

    private void Progress(string operation, int request, string message) => _post(new { type = "worktrees.progress", request, operation, message });

    private static WorktreeRequestModel RequestOf(BridgeCommandModel command, SettingsModel settings) =>
        new(command.Repository ?? string.Empty, command.Branch ?? string.Empty, ModeOf(command.Mode), command.Base, string.IsNullOrWhiteSpace(command.Folder) ? settings.WorktreeFolderOf(command.Project) : command.Folder);

    private static WorktreeBranchMode ModeOf(string? mode) => mode switch
    {
        "local" => WorktreeBranchMode.Local,
        "remote" => WorktreeBranchMode.Remote,
        _ => WorktreeBranchMode.New
    };
}
