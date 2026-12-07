namespace Tily.Host.Bridge;

public sealed class GitWatchSubscription : IDisposable
{
    private readonly string _root;
    private readonly Action<GitChangeModel> _changed;
    private int _disposed;

    internal GitWatchSubscription(string root, GitStatusShare status, Action<GitChangeModel> changed)
    {
        _root = root;
        Status = status;
        _changed = changed;
    }

    public GitStatusShare Status { get; }

    internal void Notify(GitChangeModel change)
    {
        if (Volatile.Read(ref _disposed) == 0)
        {
            _changed(change);
        }
    }

    public void Dispose()
    {
        if (Interlocked.Exchange(ref _disposed, 1) == 0)
        {
            GitWatchers.Release(_root, this);
        }
    }
}
