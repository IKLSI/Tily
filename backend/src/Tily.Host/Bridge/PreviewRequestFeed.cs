using Tily.Core.Agents;

namespace Tily.Host.Bridge;

public sealed class PreviewRequestFeed : IDisposable
{
    private const string RequestFiles = "*.json";

    private readonly PreviewRequestRepository _requests;
    private readonly Action<object> _post;
    private readonly DebouncedWatcher _watcher;
    private readonly object _sync = new();
    private bool _disposed;

    public PreviewRequestFeed(string dataDirectory, Action<object> post)
    {
        _post = post;
        _requests = new PreviewRequestRepository(dataDirectory);
        _requests.Clear();
        Directory.CreateDirectory(_requests.Directory);
        _watcher = new DebouncedWatcher(
            _requests.Directory,
            RequestFiles,
            NotifyFilters.FileName | NotifyFilters.LastWrite,
            WatcherChangeTypes.Created | WatcherChangeTypes.Changed | WatcherChangeTypes.Renamed,
            Deliver);
    }

    private void Deliver()
    {
        lock (_sync)
        {
            if (_disposed)
            {
                return;
            }

            try
            {
                foreach (var request in _requests.TakeAll())
                {
                    _post(new { type = "preview.requested", pane = request.PaneId, path = request.Path });
                }
            }
            catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
            {
            }
        }
    }

    public void Dispose()
    {
        _watcher.Dispose();
        lock (_sync)
        {
            _disposed = true;
        }
    }
}
