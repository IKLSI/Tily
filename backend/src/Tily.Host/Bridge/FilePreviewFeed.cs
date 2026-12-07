using Tily.Core.Context;
using Tily.Core.Files;

namespace Tily.Host.Bridge;

public sealed class FilePreviewFeed : IDisposable
{
    private readonly Func<string> _editorCommand;
    private readonly Action<object> _post;
    private readonly BackgroundQueue _queue;
    private readonly object _sync = new();
    private DebouncedWatcher? _watcher;
    private string? _path;

    public FilePreviewFeed(Func<string> editorCommand, Action<object> post, Action<Exception> onError)
    {
        _editorCommand = editorCommand;
        _post = post;
        _queue = new BackgroundQueue(onError);
    }

    public void Resolve(string id, string url)
    {
        var path = PreviewAddress.PathOf(url);
        var contentType = path is null ? null : PreviewTypes.PageResourceContentType(path);
        _post(new { type = "host.resourceResult", id, path = contentType is null ? null : path, contentType });
    }

    public void FollowFromPage(string url)
    {
        var current = CurrentPath();
        var path = PreviewAddress.PathOf(url);
        if (current is null || string.Equals(path, current, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var href = path is null ? url : new Uri(path).AbsoluteUri + (Uri.TryCreate(url, UriKind.Absolute, out var address) ? address.Fragment : string.Empty);
        _queue.Enqueue(() => Follow(current, href));
    }

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "preview.open":
                var path = command.RequirePath();
                _queue.Enqueue(() => Open(path, null));
                break;
            case "preview.follow":
                var current = command.RequirePath();
                var href = command.Href ?? throw new InvalidOperationException("Lien manquant.");
                _queue.Enqueue(() => Follow(current, href));
                break;
            case "preview.close":
                Watch(null);
                break;
            case "preview.save":
                var target = command.RequirePath();
                var content = command.Content ?? throw new InvalidOperationException("Contenu manquant.");
                _queue.Enqueue(() => Save(target, content, command.Version, command.Force));
                break;
            case "preview.browser":
                var page = command.RequirePath();
                _queue.Enqueue(() => LocalActions.OpenLink(new Uri(page).AbsoluteUri));
                break;
            default:
                throw command.Unknown();
        }
    }

    private string? CurrentPath()
    {
        lock (_sync)
        {
            return _path;
        }
    }

    private void Follow(string current, string href)
    {
        var link = PreviewLinks.Resolve(current, href);
        switch (link.Kind)
        {
            case PreviewLinkKind.Web:
                LocalActions.OpenLink(link.Target);
                break;
            case PreviewLinkKind.Editor:
                LocalActions.OpenFileInEditor(link.Target, _editorCommand());
                break;
            default:
                Open(link.Target, link.Anchor);
                break;
        }
    }

    private void Open(string path, string? anchor)
    {
        var preview = FilePreview.Read(path);
        Watch(path);
        PostLoaded(preview, anchor, false);
    }

    private void Save(string path, string content, string? version, bool force)
    {
        var error = TextFileWriter.Save(path, content, version, force);
        var preview = FilePreview.Read(path);
        if (error is null)
        {
            _post(new { type = "preview.saved", preview });
        }
        else
        {
            _post(new { type = "preview.saveFailed", preview, message = error });
        }
    }

    private void Reload()
    {
        string? path;
        lock (_sync)
        {
            path = _path;
        }

        if (path is not null)
        {
            _queue.Enqueue(() => PostReload(path));
        }
    }

    private void PostReload(string path)
    {
        lock (_sync)
        {
            if (!string.Equals(_path, path, StringComparison.Ordinal))
            {
                return;
            }
        }

        PostLoaded(FilePreview.Read(path), null, true);
    }

    private void PostLoaded(FilePreviewModel preview, string? anchor, bool reload)
    {
        _post(new { type = "host.previewDocument", url = preview.Url });
        _post(new { type = "preview.loaded", preview, anchor, reload });
    }

    private void Watch(string? path)
    {
        lock (_sync)
        {
            if (string.Equals(_path, path, StringComparison.Ordinal))
            {
                return;
            }

            _watcher?.Dispose();
            _watcher = path is null ? null : CreateWatcher(path);
            _path = path;
        }
    }

    private DebouncedWatcher? CreateWatcher(string path) =>
        DebouncedWatcher.TryCreate(
            Path.GetDirectoryName(path) ?? path,
            Path.GetFileName(path),
            NotifyFilters.FileName | NotifyFilters.LastWrite | NotifyFilters.Size | NotifyFilters.CreationTime,
            WatcherChangeTypes.All,
            Reload);

    public void Dispose()
    {
        lock (_sync)
        {
            _watcher?.Dispose();
            _watcher = null;
            _path = null;
        }
    }
}
