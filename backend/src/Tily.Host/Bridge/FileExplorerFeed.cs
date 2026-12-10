using Tily.Core.Context;
using Tily.Core.Files;
using Tily.Core.Git;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

public sealed class FileExplorerFeed : IDisposable
{
    private readonly Func<string> _editorCommand;
    private readonly Action<IBridgeMessage> _post;
    private readonly BackgroundQueue _queue;
    private readonly BackgroundQueue _searchQueue;
    private CancellationTokenSource _search = new();
    private readonly Dictionary<string, DebouncedWatcher?> _watchers = new(StringComparer.Ordinal);
    private readonly object _sync = new();
    private readonly ExplorerGitMarks _gitMarks;

    public FileExplorerFeed(Func<string> editorCommand, Action<IBridgeMessage> post, Action<Exception> onError)
    {
        _editorCommand = editorCommand;
        _post = post;
        _queue = new BackgroundQueue(onError);
        _searchQueue = new BackgroundQueue(onError);
        _gitMarks = new ExplorerGitMarks(post, onError);
    }

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "files.watch":
                Watch(command.Paths ?? []);
                break;
            case "files.refresh":
                List(WatchedPaths());
                _gitMarks.Refresh();
                break;
            case "files.open":
                LocalActions.OpenFileInEditor(command.RequirePath(), _editorCommand());
                break;
            case "files.openAt":
                var location = command.RequirePath();
                _queue.Enqueue(() => OpenAt(command.Cwd, location, command.Line, command.Column, command));
                break;
            case "files.search":
                var folder = command.RequirePath();
                var cancellation = RestartSearch();
                _searchQueue.Enqueue(() => PostProjectFiles(folder, cancellation));
                break;
            case "files.grep":
                var searched = command.RequirePath();
                var grepCancellation = RestartSearch();
                var request = command.Request;
                _searchQueue.Enqueue(() => ProjectSearchFeed.Post(_post, request, searched, command.Query ?? string.Empty, new ProjectSearchOptionsModel(command.CaseSensitive, command.WholeWord, command.Regex), grepCancellation));
                break;
            case "files.reveal":
                LocalActions.RevealInExplorer(command.RequirePath());
                break;
            case "files.create":
                Create(command.RequirePath(), command.Name, command.Kind);
                break;
            case "files.rename":
                Rename(command.RequirePath(), RequireParent(command), command.Name);
                break;
            case "files.delete":
                Delete(command.RequirePath(), RequireParent(command));
                break;
            default:
                throw command.Unknown();
        }
    }

    private void Watch(string[] paths)
    {
        _gitMarks.Follow(paths.FirstOrDefault() ?? string.Empty);
        List<string> added;
        lock (_sync)
        {
            var wanted = paths.ToHashSet(StringComparer.Ordinal);
            foreach (var removed in _watchers.Keys.Where(path => !wanted.Contains(path)).ToList())
            {
                _watchers[removed]?.Dispose();
                _watchers.Remove(removed);
            }

            added = wanted.Where(path => !_watchers.ContainsKey(path)).ToList();
            foreach (var path in added)
            {
                _watchers[path] = CreateWatcher(path);
            }
        }

        List(added);
    }

    private DebouncedWatcher? CreateWatcher(string path) =>
        Path.IsPathFullyQualified(path)
            ? DebouncedWatcher.TryCreate(
                path,
                DebouncedWatcher.AllFiles,
                NotifyFilters.FileName | NotifyFilters.DirectoryName,
                WatcherChangeTypes.Created | WatcherChangeTypes.Deleted | WatcherChangeTypes.Renamed,
                () => ListIfWatched(path),
                true)
            : null;

    private void ListIfWatched(string path)
    {
        lock (_sync)
        {
            if (!_watchers.ContainsKey(path))
            {
                return;
            }
        }

        List([path]);
    }

    private List<string> WatchedPaths()
    {
        lock (_sync)
        {
            return _watchers.Keys.ToList();
        }
    }

    private void List(IEnumerable<string> paths)
    {
        foreach (var path in paths)
        {
            _queue.Enqueue(() => PostListing(path));
        }
    }

    private void PostListing(string path)
    {
        var listing = FileExplorer.List(path);
        _post(new FilesListedMessage(Path: listing.Path, Entries: listing.Entries, Total: listing.Total, Error: listing.Error));
    }

    private CancellationToken RestartSearch()
    {
        var next = new CancellationTokenSource();
        var previous = Interlocked.Exchange(ref _search, next);
        previous.Cancel();
        previous.Dispose();
        return next.Token;
    }

    private void PostProjectFiles(string folder, CancellationToken cancellation)
    {
        if (cancellation.IsCancellationRequested)
        {
            return;
        }

        try
        {
            var listing = ProjectFiles.List(new GitRunner(), folder, cancellation: cancellation);
            _post(new FilesSearchedMessage(
                Path: folder,
                Root: listing.Root,
                Files: listing.Files,
                Changed: listing.Changed,
                Truncated: listing.Truncated,
                Error: null));
        }
        catch (Exception exception)
        {
            if (exception is OperationCanceledException)
            {
                return;
            }

            _post(new FilesSearchedMessage(Path: folder, Root: folder, Files: [], Changed: [], Truncated: false, Error: UserErrorMessage.Of(exception)));
        }
    }

    private void OpenAt(string? folder, string location, int line, int column, BridgeCommandModel command)
    {
        if (command.Alternative is { } alternative && EditorLocation.ExistingExactly(folder, alternative, File.Exists) is { } whole)
        {
            LocalActions.OpenFileInEditor(whole, _editorCommand(), command.AlternativeLine, command.AlternativeColumn);
            return;
        }

        var path = EditorLocation.ResolveExisting(folder, location, File.Exists)
            ?? throw new InvalidOperationException($"Fichier introuvable : {EditorLocation.Resolve(folder, location)}");
        LocalActions.OpenFileInEditor(path, _editorCommand(), line, column);
    }

    private void Create(string parent, string? name, string? kind) =>
        _queue.Enqueue(() =>
        {
            var path = kind == "folder" ? FileExplorer.CreateFolder(parent, name ?? string.Empty) : FileExplorer.CreateFile(parent, name ?? string.Empty);
            PostListing(parent);
            _post(new FilesCreatedMessage(path));
        });

    private void Rename(string path, string parent, string? name) =>
        _queue.Enqueue(() =>
        {
            var target = FileExplorer.Rename(path, name ?? string.Empty);
            PostListing(parent);
            _post(new FilesRenamedMessage(path, target));
        });

    private void Delete(string path, string parent) =>
        _queue.Enqueue(() =>
        {
            RecycleBin.Send(path);
            PostListing(parent);
            _post(new FilesDeletedMessage(path));
        });

    private static string RequireParent(BridgeCommandModel command) =>
        command.Parent ?? throw new InvalidOperationException("Dossier parent manquant.");

    public void Dispose()
    {
        _gitMarks.Dispose();
        _search.Cancel();
        _search.Dispose();
        lock (_sync)
        {
            foreach (var watcher in _watchers.Values)
            {
                watcher?.Dispose();
            }

            _watchers.Clear();
        }
    }
}
