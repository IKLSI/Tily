using Tily.Core.Git;

namespace Tily.Host.Bridge;

public static class GitWatchers
{
    private static readonly object Sync = new();
    private static readonly Dictionary<string, GitWatcher> ByRoot = new(StringComparer.OrdinalIgnoreCase);

    public static GitWatchSubscription Subscribe(GitLocationModel location, Action<GitChangeModel> changed)
    {
        lock (Sync)
        {
            if (!ByRoot.TryGetValue(location.Root, out var watcher))
            {
                watcher = new GitWatcher(location);
                ByRoot.Add(location.Root, watcher);
            }

            var subscription = new GitWatchSubscription(location.Root, watcher.Status, changed);
            watcher.Attach(subscription);
            return subscription;
        }
    }

    internal static void Release(string root, GitWatchSubscription subscription)
    {
        GitWatcher? released = null;
        lock (Sync)
        {
            if (ByRoot.TryGetValue(root, out var watcher) && watcher.Detach(subscription))
            {
                ByRoot.Remove(root);
                released = watcher;
            }
        }

        released?.Dispose();
    }
}
