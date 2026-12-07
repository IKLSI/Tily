namespace Tily.Host.Bridge;

public sealed class DebouncedWatcher : IDisposable
{
    public const string AllFiles = "*";
    public static readonly TimeSpan ChangeDelay = TimeSpan.FromMilliseconds(150);

    private readonly Timer _timer;
    private readonly FileSystemWatcher _watcher;

    public DebouncedWatcher(string directory, string filter, NotifyFilters notifyFilter, WatcherChangeTypes changes, Action changed, bool reportErrors = false)
    {
        _timer = new Timer(_ => changed());
        _watcher = new FileSystemWatcher(directory, filter) { NotifyFilter = notifyFilter };
        Subscribe(changes, reportErrors);
        _watcher.EnableRaisingEvents = true;
    }

    public static DebouncedWatcher? TryCreate(string directory, string filter, NotifyFilters notifyFilter, WatcherChangeTypes changes, Action changed, bool reportErrors = false)
    {
        try
        {
            return new DebouncedWatcher(directory, filter, notifyFilter, changes, changed, reportErrors);
        }
        catch (Exception exception) when (exception is ArgumentException or IOException or UnauthorizedAccessException or InvalidOperationException)
        {
            return null;
        }
    }

    private void Subscribe(WatcherChangeTypes changes, bool reportErrors)
    {
        if (changes.HasFlag(WatcherChangeTypes.Created))
        {
            _watcher.Created += (_, _) => Schedule();
        }

        if (changes.HasFlag(WatcherChangeTypes.Changed))
        {
            _watcher.Changed += (_, _) => Schedule();
        }

        if (changes.HasFlag(WatcherChangeTypes.Deleted))
        {
            _watcher.Deleted += (_, _) => Schedule();
        }

        if (changes.HasFlag(WatcherChangeTypes.Renamed))
        {
            _watcher.Renamed += (_, _) => Schedule();
        }

        if (reportErrors)
        {
            _watcher.Error += (_, _) => Schedule();
        }
    }

    private void Schedule()
    {
        try
        {
            _timer.Change(ChangeDelay, Timeout.InfiniteTimeSpan);
        }
        catch (ObjectDisposedException)
        {
        }
    }

    public void Dispose()
    {
        _watcher.Dispose();
        _timer.Dispose();
    }
}
