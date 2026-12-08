using Tily.Core.Forge;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

public sealed class ForgeFeed
{
    private readonly Action<IBridgeMessage> _post;
    private readonly ForgeService _service;
    private readonly Action _gitChanged;
    private readonly BackgroundQueue _lists;
    private readonly BackgroundQueue _branches;
    private readonly BackgroundQueue _forms;

    public ForgeFeed(Action<IBridgeMessage> post, Func<string> baseBranch, Action gitChanged, Action<Exception> onError)
    {
        _post = post;
        _service = new ForgeService(baseBranch: baseBranch);
        _gitChanged = gitChanged;
        _lists = new BackgroundQueue(onError);
        _branches = new BackgroundQueue(onError);
        _forms = new BackgroundQueue(onError);
    }

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "forge.list":
                List(command);
                break;
            case "forge.branch":
                Branch(command);
                break;
            case "forge.form":
                Form(command);
                break;
            case "forge.compare":
                Compare(command);
                break;
            case "forge.create":
                Create(command);
                break;
            case "forge.update":
                Update(command);
                break;
            default:
                throw command.Unknown();
        }
    }

    private void List(BridgeCommandModel command)
    {
        var path = command.RequirePath();
        var request = command.Request;
        _lists.Enqueue(() => BridgeReply.Post(
            _post,
            () => new ForgeListedMessage(request, path, _service.List(path)),
            error => new ForgeFailedMessage(Type: "forge.listed", Request: request, Path: path, Source: null, Error: error)));
    }

    private void Branch(BridgeCommandModel command)
    {
        var path = command.RequirePath();
        var branch = command.Branch ?? throw new InvalidOperationException("Branche manquante.");
        var force = command.Force;
        _branches.Enqueue(() =>
        {
            BranchMergeRequestsModel result;
            try
            {
                result = _service.ForBranch(path, branch, force);
            }
            catch (Exception exception)
            {
                result = new BranchMergeRequestsModel(null, [], UserErrorMessage.Of(exception));
            }

            _post(new ForgeBranchListedMessage(path, branch, result));
        });
    }

    private void Form(BridgeCommandModel command)
    {
        var path = command.RequirePath();
        var request = command.Request;
        var source = command.Branch;
        var target = command.Target;
        var number = NumberOf(command);
        _forms.Enqueue(() => BridgeReply.Post(
            _post,
            () => new ForgeFormLoadedMessage(request, path, _service.FormData(path, source, number, target)),
            error => new ForgeFailedMessage(Type: "forge.formLoaded", Request: request, Path: path, Source: null, Error: error)));
    }

    private void Compare(BridgeCommandModel command)
    {
        var path = command.RequirePath();
        var source = command.Branch ?? throw new InvalidOperationException("Branche manquante.");
        var target = command.Target ?? string.Empty;
        var request = command.Request;
        var number = NumberOf(command);
        _forms.Enqueue(() => BridgeReply.Post(
            _post,
            () => new ForgeComparedMessage(request, path, _service.BranchInfo(path, source, target, number)),
            error => new ForgeFailedMessage(Type: "forge.compared", Request: request, Path: path, Source: null, Error: error)));
    }

    private void Create(BridgeCommandModel command)
    {
        var path = command.RequirePath();
        var request = command.Request;
        var input = command.MergeRequest;
        var push = command.Push;
        var source = input?.SourceBranch;
        EnqueueChange(push, () => BridgeReply.Post(
            _post,
            () => new ForgeCreatedMessage(Request: request, Path: path, Source: source, Created: _service.Create(path, input, push)),
            error => new ForgeFailedMessage(Type: "forge.created", Request: request, Path: path, Source: source, Error: error)));
    }

    private void Update(BridgeCommandModel command)
    {
        var path = command.RequirePath();
        var request = command.Request;
        var number = command.Number;
        var original = command.Original;
        var input = command.MergeRequest;
        var push = command.Push;
        var close = command.Close;
        var source = input?.SourceBranch;
        EnqueueChange(push, () => BridgeReply.Post(
            _post,
            () => new ForgeUpdatedMessage(Request: request, Path: path, Source: source, Updated: _service.Update(path, number, original, input, push, close)),
            error => new ForgeFailedMessage(Type: "forge.updated", Request: request, Path: path, Source: source, Error: error)));
    }

    private void EnqueueChange(bool push, Action change) =>
        _forms.Enqueue(() =>
        {
            try
            {
                change();
            }
            finally
            {
                if (push)
                {
                    _gitChanged();
                }
            }
        });

    private static int? NumberOf(BridgeCommandModel command) => command.Number > 0 ? command.Number : null;
}
