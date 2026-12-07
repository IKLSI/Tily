namespace Tily.Core.Git;

public static class GitRefNames
{
    public const string Heads = "refs/heads/";
    public const string Remotes = "refs/remotes/";
    public const string Tags = "refs/tags/";

    public static string? RemoteOf(IEnumerable<string> remotes, string remoteBranch) =>
        remotes
            .Where(remote => remoteBranch.StartsWith($"{remote}/", StringComparison.Ordinal) && remoteBranch.Length > remote.Length + 1)
            .OrderByDescending(remote => remote.Length)
            .FirstOrDefault();
}
