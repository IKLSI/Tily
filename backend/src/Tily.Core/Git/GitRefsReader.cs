namespace Tily.Core.Git;

public static class GitRefsReader
{
    private const string RefFormat = "--format=%(refname)%1f%(objectname)%1f%(*objectname)%1f%(upstream:short)%1f%(upstream:track,nobracket)%1f%(symref)%1f%(HEAD)";
    private const string CurrentMarker = "*";
    private static readonly string StashFormat = GitCommitFields.Format("%gs");

    public static async Task<GitRefsModel> ReadAsync(GitRepository repository)
    {
        var remotesRead = repository.RemotesAsync();
        var mergedRead = repository.RunAsync("for-each-ref", "--merged=HEAD", "--format=%(refname)", "refs/heads");
        var refsRead = repository.ReadAsync(new GitRunOptionsModel(NeutralLocale: true), "for-each-ref", RefFormat, "refs/heads", "refs/remotes", "refs/tags");
        await Task.WhenAll(remotesRead, mergedRead, refsRead).ConfigureAwait(false);
        var refs = GitText.Lines(await refsRead.ConfigureAwait(false));
        var remotes = await remotesRead.ConfigureAwait(false);
        var mergedOutput = await mergedRead.ConfigureAwait(false);
        var merged = mergedOutput.Succeeded ? GitText.Lines(mergedOutput.Output).ToHashSet(StringComparer.Ordinal) : [];
        var branches = new List<GitBranchModel>();
        var remoteBranches = new List<GitRemoteBranchModel>();
        var tags = new List<GitTagModel>();
        foreach (var line in refs)
        {
            var fields = line.Split(GitText.FieldSeparator);
            if (fields.Length < 7)
            {
                continue;
            }

            var (refName, sha, peeled, upstream, track, symref) = (fields[0], fields[1], fields[2], fields[3], fields[4], fields[5]);
            if (refName.StartsWith(GitRefNames.Heads, StringComparison.Ordinal))
            {
                var name = refName[GitRefNames.Heads.Length..];
                var (ahead, behind, gone) = ParseTrack(track);
                branches.Add(new GitBranchModel(name, sha, upstream.Length > 0 ? upstream : null, ahead, behind, gone, fields[6] == CurrentMarker, merged.Contains(refName)));
            }
            else if (refName.StartsWith(GitRefNames.Remotes, StringComparison.Ordinal) && symref.Length == 0)
            {
                var shortName = refName[GitRefNames.Remotes.Length..];
                var remote = GitRefNames.RemoteOf(remotes, shortName);
                if (remote is not null)
                {
                    remoteBranches.Add(new GitRemoteBranchModel(shortName, remote, shortName[(remote.Length + 1)..], sha));
                }
            }
            else if (refName.StartsWith(GitRefNames.Tags, StringComparison.Ordinal))
            {
                tags.Add(new GitTagModel(refName[GitRefNames.Tags.Length..], peeled.Length > 0 ? peeled : sha));
            }
        }

        return new GitRefsModel(branches, remoteBranches, tags, remotes);
    }

    public static IReadOnlyList<GitStashModel> ReadStashes(GitRepository repository) => ParseStashes(repository.Run("stash", "list", StashFormat));

    public static async Task<IReadOnlyList<GitStashModel>> ReadStashesAsync(GitRepository repository) =>
        ParseStashes(await repository.RunAsync("stash", "list", StashFormat).ConfigureAwait(false));

    private static IReadOnlyList<GitStashModel> ParseStashes(GitOutputModel output)
    {
        if (!output.Succeeded)
        {
            return [];
        }

        return GitText.Lines(output.Output)
            .Select((line, index) => (Index: index, Commit: GitCommitFields.Parse(line)))
            .Where(entry => entry.Commit is not null)
            .Select(entry => new GitStashModel(
                entry.Index,
                entry.Commit!.Sha,
                entry.Commit.Message,
                entry.Commit.Parents.FirstOrDefault() ?? string.Empty,
                entry.Commit.Author,
                entry.Commit.Email,
                entry.Commit.Date))
            .ToList();
    }

    private static (int Ahead, int Behind, bool Gone) ParseTrack(string track)
    {
        if (track == "gone")
        {
            return (0, 0, true);
        }

        var (ahead, behind) = (0, 0);
        foreach (var part in track.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var pieces = part.Split(' ');
            if (pieces.Length == 2 && int.TryParse(pieces[1], out var value))
            {
                ahead = pieces[0] == "ahead" ? value : ahead;
                behind = pieces[0] == "behind" ? value : behind;
            }
        }

        return (ahead, behind, false);
    }
}
