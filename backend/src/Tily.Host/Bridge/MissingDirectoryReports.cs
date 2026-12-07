using Tily.Core.Context;

namespace Tily.Host.Bridge;

public sealed class MissingDirectoryReports
{
    private readonly object _sync = new();
    private readonly Dictionary<string, string> _reported = new(StringComparer.Ordinal);

    public IReadOnlyList<MissingDirectoryModel> Fresh(IReadOnlyList<MissingDirectoryModel> missing)
    {
        var stillMissing = missing.Select(entry => entry.PaneId).ToHashSet(StringComparer.Ordinal);
        lock (_sync)
        {
            foreach (var paneId in _reported.Keys.Where(paneId => !stillMissing.Contains(paneId)).ToList())
            {
                _reported.Remove(paneId);
            }

            var fresh = missing.Where(entry => !(_reported.TryGetValue(entry.PaneId, out var path) && path == entry.Path)).ToList();
            foreach (var entry in fresh)
            {
                _reported[entry.PaneId] = entry.Path;
            }

            return fresh;
        }
    }

    public void Forget(string paneId)
    {
        lock (_sync)
        {
            _reported.Remove(paneId);
        }
    }
}
