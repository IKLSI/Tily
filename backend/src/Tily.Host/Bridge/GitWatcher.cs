using System.Diagnostics;
using Tily.Core.Git;

namespace Tily.Host.Bridge;

[Flags]
public enum GitChangeScope
{
    None = 0,
    WorkingTree = 1,
    Repository = 2
}

public sealed record GitChangeModel(GitChangeScope Scope, long LastEvent);

public sealed class GitWatcher : IDisposable
{
    private const int BufferSize = 64 * 1024;
    private static readonly TimeSpan ChangeDelay = TimeSpan.FromMilliseconds(300);

    private readonly string _root;
    private readonly GitWatchPathsModel _paths;
    private readonly List<FileSystemWatcher> _watchers = [];
    private readonly Timer _timer;
    private GitWatchSubscription[] _subscribers = [];
    private int _scheduled;
    private int _scope;
    private long _lastEvent;
    private bool _disposed;

    internal GitWatcher(GitLocationModel location)
    {
        _root = location.Root;
        _paths = GitWatchPathsModel.From(location);
        _timer = new Timer(_ => Fire());
        foreach (var directory in new[] { location.Root, location.GitDirectory, location.CommonDirectory }.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            if (directory == location.Root || !GitChangeScopes.IsWithin(directory, location.Root, _paths.RootPrefix))
            {
                Add(directory);
            }
        }
    }

    internal GitStatusShare Status { get; } = new();

    internal void Attach(GitWatchSubscription subscriber) => Volatile.Write(ref _subscribers, [.. _subscribers, subscriber]);

    internal bool Detach(GitWatchSubscription subscriber)
    {
        Volatile.Write(ref _subscribers, Array.FindAll(_subscribers, candidate => !ReferenceEquals(candidate, subscriber)));
        return _subscribers.Length == 0;
    }

    private void Add(string directory)
    {
        try
        {
            var watcher = new FileSystemWatcher(directory)
            {
                IncludeSubdirectories = true,
                InternalBufferSize = BufferSize,
                NotifyFilter = NotifyFilters.FileName | NotifyFilters.DirectoryName | NotifyFilters.LastWrite | NotifyFilters.Size
            };
            watcher.Changed += (_, args) => Signal(args.FullPath);
            watcher.Created += (_, args) => Signal(args.FullPath);
            watcher.Deleted += (_, args) => Signal(args.FullPath);
            watcher.Renamed += (_, args) => Signal(args.FullPath);
            watcher.Error += (_, _) => Schedule(GitChangeScope.Repository);
            watcher.EnableRaisingEvents = true;
            _watchers.Add(watcher);
        }
        catch (Exception exception) when (exception is ArgumentException or IOException or UnauthorizedAccessException)
        {
        }
    }

    private void Signal(string path)
    {
        var scope = GitChangeScopes.Of(path, _paths);
        if (scope != GitChangeScope.None)
        {
            Schedule(scope);
        }
    }

    private void Schedule(GitChangeScope scope)
    {
        Interlocked.Or(ref _scope, (int)scope);
        Volatile.Write(ref _lastEvent, Stopwatch.GetTimestamp());
        if (Volatile.Read(ref _disposed) || Interlocked.Exchange(ref _scheduled, 1) != 0)
        {
            return;
        }

        try
        {
            _timer.Change(ChangeDelay, Timeout.InfiniteTimeSpan);
        }
        catch (ObjectDisposedException)
        {
        }
    }

    private void Fire()
    {
        Interlocked.Exchange(ref _scheduled, 0);
        var scope = (GitChangeScope)Interlocked.Exchange(ref _scope, 0);
        if (scope == GitChangeScope.None || Volatile.Read(ref _disposed))
        {
            return;
        }

        var change = new GitChangeModel(scope, Volatile.Read(ref _lastEvent));
        foreach (var subscriber in Volatile.Read(ref _subscribers))
        {
            subscriber.Notify(change);
        }
    }

    public void Dispose()
    {
        Volatile.Write(ref _disposed, true);
        _timer.Dispose();
        foreach (var watcher in _watchers)
        {
            watcher.Dispose();
        }
    }
}
