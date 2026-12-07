using Tily.Core.Git;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Git;

public sealed class GitConflictReaderTests : IDisposable
{
    private readonly GitSandbox _sandbox = new();

    [MacFact]
    public void Read_WhenContentIsBinary_ThenReportsBinaryView()
    {
        CreateConflict("a\0b\n", "ours\0\n", "theirs\0\n");

        var file = GitConflictReader.Read(_sandbox.Repository, "f.txt");

        Assert.Equal(GitConflictView.Binary, file.View);
    }

    [MacFact]
    public void Read_WhenContentIsTooLarge_ThenReportsTooLargeView()
    {
        var large = new string('x', GitConflictReader.MaxBytes + 1) + "\n";
        CreateConflict("a\n", large, "theirs\n");

        var file = GitConflictReader.Read(_sandbox.Repository, "f.txt");

        Assert.Equal(GitConflictView.TooLarge, file.View);
    }

    [MacFact]
    public void Read_WhenOneSideDeleted_ThenReportsPresenceViewWithMissingSide()
    {
        _sandbox.Commit("Base", ("f.txt", "a\n"));
        _sandbox.Git("checkout", "-q", "-b", "feature");
        _sandbox.Commit("Feature", ("f.txt", "theirs\n"));
        _sandbox.Git("checkout", "-q", "main");
        _sandbox.Git("rm", "-q", "f.txt");
        _sandbox.Git("commit", "-q", "-m", "Suppression");
        _sandbox.Repository.Run("merge", "feature");

        var file = GitConflictReader.Read(_sandbox.Repository, "f.txt");

        Assert.Equal((GitConflictView.Presence, GitConflictKind.DeletedByUs, false, true), (file.View, file.Kind, file.OursExists, file.TheirsExists));
    }

    [MacFact]
    public void RequireConflict_WhenOtherFileIsConflicted_ThenRefusesThisOne()
    {
        CreateConflict("a\n", "ours\n", "theirs\n");
        _sandbox.Write("autre.txt", "x\n");

        Assert.Throws<GitCommandException>(() => GitConflictReader.RequireConflict(_sandbox.Repository, "autre.txt"));
    }

    private void CreateConflict(string baseContent, string ours, string theirs)
    {
        _sandbox.Commit("Base", ("f.txt", baseContent));
        _sandbox.Git("checkout", "-q", "-b", "feature");
        _sandbox.Commit("Feature", ("f.txt", theirs));
        _sandbox.Git("checkout", "-q", "main");
        _sandbox.Commit("Main", ("f.txt", ours));
        _sandbox.Repository.Run("merge", "feature");
    }

    public void Dispose() => _sandbox.Dispose();
}
