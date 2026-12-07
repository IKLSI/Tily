using Tily.Core.Git;

namespace Tily.Host.Bridge;

public sealed record GitWatchPathsModel(string RootPrefix, string[] GitDirectories, string[] GitPrefixes)
{
    public static GitWatchPathsModel From(GitLocationModel location) =>
        new(
            GitChangeScopes.PrefixOf(location.Root),
            [location.GitDirectory, location.CommonDirectory],
            [GitChangeScopes.PrefixOf(location.GitDirectory), GitChangeScopes.PrefixOf(location.CommonDirectory)]);
}

public static class GitChangeScopes
{
    private const string WorktreesEntry = "worktrees";
    private const string IndexEntry = "index";
    private const string LockSuffix = ".lock";
    private const int WorktreeEntryDepth = 2;

    private static readonly HashSet<string> GitEntries = new(StringComparer.OrdinalIgnoreCase)
    {
        "HEAD", "index", "packed-refs", "refs", "MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "REBASE_HEAD", "rebase-merge", "rebase-apply"
    };

    private static readonly HashSet<string> WorktreeEntries = new(StringComparer.OrdinalIgnoreCase) { "HEAD", "locked", "gitdir" };
    private static readonly HashSet<string> BuildOutputEntries = new(StringComparer.OrdinalIgnoreCase)
    {
        "node_modules", "bin", "obj", "dist", ".next", "target"
    };

    private static readonly HashSet<string>.AlternateLookup<ReadOnlySpan<char>> BuildOutputLookup = BuildOutputEntries.GetAlternateLookup<ReadOnlySpan<char>>();

    public static GitChangeScope Of(string path, GitWatchPathsModel paths)
    {
        string? gitDirectory = null;
        for (var index = 0; index < paths.GitDirectories.Length; index++)
        {
            if (IsWithin(path, paths.GitDirectories[index], paths.GitPrefixes[index]))
            {
                gitDirectory = paths.GitDirectories[index];
                break;
            }
        }

        if (gitDirectory is null)
        {
            return IsBuildOutput(path, paths.RootPrefix) ? GitChangeScope.None : GitChangeScope.WorkingTree;
        }

        var relative = Path.GetRelativePath(gitDirectory, path);
        if (relative.EndsWith(LockSuffix, StringComparison.OrdinalIgnoreCase))
        {
            return GitChangeScope.None;
        }

        var parts = relative.Split(Path.DirectorySeparatorChar);
        var relevant = string.Equals(parts[0], WorktreesEntry, StringComparison.OrdinalIgnoreCase)
            ? parts.Length <= WorktreeEntryDepth || WorktreeEntries.Contains(parts[WorktreeEntryDepth])
            : GitEntries.Contains(parts[0]);
        if (!relevant)
        {
            return GitChangeScope.None;
        }

        return string.Equals(parts[0], IndexEntry, StringComparison.OrdinalIgnoreCase) ? GitChangeScope.WorkingTree : GitChangeScope.Repository;
    }

    public static string PrefixOf(string directory) => directory.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;

    public static bool IsWithin(string path, string directory, string prefix) =>
        path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)
        || string.Equals(path, directory, StringComparison.OrdinalIgnoreCase);

    private static bool IsBuildOutput(string path, string rootPrefix)
    {
        if (!path.StartsWith(rootPrefix, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var relative = path.AsSpan(rootPrefix.Length);
        foreach (var part in relative.Split(Path.DirectorySeparatorChar))
        {
            if (BuildOutputLookup.Contains(relative[part]))
            {
                return true;
            }
        }

        return false;
    }
}
