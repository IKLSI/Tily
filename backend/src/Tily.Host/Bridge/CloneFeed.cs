using Tily.Core.Clone;
using Tily.Core.Git;
using Tily.Core.Settings;
using Tily.Core.StatusLog;
using Tily.Core.Worktrees;

namespace Tily.Host.Bridge;

public sealed class CloneFeed
{
    private readonly Action<IBridgeMessage> _post;
    private readonly Func<SettingsModel> _settings;
    private readonly GitRunner _runner = new();
    private readonly BackgroundQueue _plans;
    private readonly BackgroundQueue _operations;

    public CloneFeed(Action<IBridgeMessage> post, Func<SettingsModel> settings, Action<Exception> onError)
    {
        _post = post;
        _settings = settings;
        _plans = new BackgroundQueue(onError);
        _operations = new BackgroundQueue(onError);
    }

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "clone.suggest":
                _plans.Enqueue(() => _post(new CloneSuggestedMessage(command.Request, CloneAddress.Suggestion(command.Url))));
                break;
            case "clone.plan":
                _plans.Enqueue(() => Plan(command));
                break;
            case "clone.start":
                _operations.Enqueue(() => Start(command));
                break;
            default:
                throw command.Unknown();
        }
    }

    private void Plan(BridgeCommandModel command)
    {
        var roots = Roots();
        BridgeReply.Post(
            _post,
            () => new ClonePlannedMessage(command.Request, ClonePlanner.Plan(RequestOf(command), roots[0]), roots),
            error => new ClonePlannedMessage(command.Request, new ClonePlanModel(command.Name ?? string.Empty, command.Folder ?? string.Empty, null, null, error), roots),
            exception => exception is InvalidOperationException or ArgumentException or IOException or UnauthorizedAccessException);
    }

    private void Start(BridgeCommandModel command)
    {
        var request = command.Request;
        try
        {
            var claude = ClaudeLaunchCommand.For(command.Claude, command.ClaudePrompt);
            var result = RepositoryCloner.Clone(_runner, RequestOf(command), Roots()[0], message => _post(new CloneProgressMessage(request, message)));
            var install = WorktreeCreator.InstallCommandFor(result.Path, command.Install);
            _post(new CloneDoneMessage(Request: request, Path: result.Path, Name: result.Name, Install: install, Claude: claude));
        }
        catch (Exception exception)
        {
            _post(new CloneFailedMessage(request, UserErrorMessage.Of(exception), BridgeReply.OutputOf(exception)));
        }
    }

    private IReadOnlyList<string> Roots() => [_settings().ProjectsRoot];

    private static CloneRequestModel RequestOf(BridgeCommandModel command) => new(command.Url, command.Folder, command.Name);
}
