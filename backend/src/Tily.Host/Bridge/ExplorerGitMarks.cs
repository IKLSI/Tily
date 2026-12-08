using System.ComponentModel;
using Tily.Core.Git;

namespace Tily.Host.Bridge;

public sealed class ExplorerGitMarks : IDisposable
{
    private readonly GitRunner _runner = new();
    private readonly Action<IBridgeMessage> _post;
    private readonly BackgroundQueue _queue;
    private readonly object _sync = new();
    private string _folder = string.Empty;
    private GitLocationModel? _location;
    private string? _displayRoot;
    private GitWatchSubscription? _watcher;
    private SerializedJson? _lastMarks;
    private int _refreshQueued;
    private long _readAt;
    private long _pendingNotBefore;

    public ExplorerGitMarks(Action<IBridgeMessage> post, Action<Exception> onError)
    {
        _post = post;
        _queue = new BackgroundQueue(onError);
    }

    public void Follow(string folder)
    {
        lock (_sync)
        {
            if (string.Equals(_folder, folder, StringComparison.Ordinal))
            {
                return;
            }

            _folder = folder;
        }

        _queue.Enqueue(() => Locate(folder, false));
    }

    public void Refresh()
    {
        string folder;
        lock (_sync)
        {
            folder = _folder;
        }

        _queue.Enqueue(() => Locate(folder, true));
    }

    private void Locate(string folder, bool force)
    {
        var location = LocationOf(folder);
        var displayRoot = location is null ? null : DisplayRootOf(folder, location);
        lock (_sync)
        {
            if (!string.Equals(_folder, folder, StringComparison.Ordinal))
            {
                return;
            }

            if (force || !string.Equals(location?.Root, _location?.Root, StringComparison.OrdinalIgnoreCase) || !string.Equals(displayRoot, _displayRoot, StringComparison.OrdinalIgnoreCase))
            {
                _watcher?.Dispose();
                _watcher = location is null ? null : GitWatchers.Subscribe(location, ScheduleMarks);
                _location = location;
                _displayRoot = displayRoot;
                _lastMarks = null;
                _readAt = 0;
            }
        }

        PostMarks(long.MaxValue);
    }

    private void ScheduleMarks(GitChangeModel change)
    {
        lock (_sync)
        {
            if (change.LastEvent < _readAt)
            {
                return;
            }

            _pendingNotBefore = Math.Max(_pendingNotBefore, change.LastEvent);
        }

        if (Interlocked.Exchange(ref _refreshQueued, 1) == 0)
        {
            _queue.Enqueue(() =>
            {
                Interlocked.Exchange(ref _refreshQueued, 0);
                long notBefore;
                lock (_sync)
                {
                    (notBefore, _pendingNotBefore) = (_pendingNotBefore, 0);
                }

                PostMarks(notBefore);
            });
        }
    }

    private GitLocationModel? LocationOf(string folder)
    {
        if (folder.Length == 0 || !GitRunner.IsInstalled)
        {
            return null;
        }

        try
        {
            return GitRepository.Locate(_runner, folder);
        }
        catch (Exception exception) when (IsGitFailure(exception))
        {
            return null;
        }
    }

    private string DisplayRootOf(string folder, GitLocationModel location) => GitPathMarks.DisplayRootFrom(_runner, folder, location.Root);

    private void PostMarks(long notBefore)
    {
        GitLocationModel? location;
        GitWatchSubscription? watcher;
        string? displayRoot;
        lock (_sync)
        {
            (location, watcher, displayRoot) = (_location, _watcher, _displayRoot);
        }

        var marks = location is null || watcher is null || displayRoot is null ? [] : Read(location, watcher, displayRoot, notBefore);
        var json = SerializedJson.Of(marks, BridgeJson.Git.IReadOnlyListGitPathMarkModel);
        lock (_sync)
        {
            if (!ReferenceEquals(location, _location) || json.SameAs(_lastMarks))
            {
                return;
            }

            _lastMarks = json;
        }

        _post(new FilesGitMarksMessage(displayRoot, json));
    }

    private IReadOnlyList<GitPathMarkModel> Read(GitLocationModel location, GitWatchSubscription watcher, string displayRoot, long notBefore)
    {
        if (!Directory.Exists(location.Root))
        {
            return [];
        }

        try
        {
            var read = watcher.Status.Read(new GitRepository(_runner, location), notBefore);
            lock (_sync)
            {
                _readAt = ReferenceEquals(watcher, _watcher) ? read.StartedAt : _readAt;
            }

            return GitPathMarks.From(displayRoot, read.Status);
        }
        catch (Exception exception) when (IsGitFailure(exception))
        {
            return [];
        }
    }

    private static bool IsGitFailure(Exception exception) => exception is GitCommandException or Win32Exception or IOException or InvalidOperationException;

    public void Dispose()
    {
        lock (_sync)
        {
            _watcher?.Dispose();
            _watcher = null;
            _location = null;
        }
    }
}
