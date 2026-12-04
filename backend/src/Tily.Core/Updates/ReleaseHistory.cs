namespace Tily.Core.Updates;

public static class ReleaseHistory
{
    public static IReadOnlyList<ReleaseHistoryModel> Since(IEnumerable<ReleaseHistoryModel> history, string currentVersion, string latestVersion)
    {
        if (!Version.TryParse(currentVersion, out var current) || !Version.TryParse(latestVersion, out var latest))
        {
            return [];
        }

        return history
            .Select(entry => (Entry: entry, Version: Version.TryParse(entry.Version, out var parsed) ? parsed : null))
            .Where(item => item.Version is not null && item.Version > current && item.Version <= latest)
            .OrderByDescending(item => item.Version)
            .Select(item => item.Entry)
            .ToList();
    }
}
