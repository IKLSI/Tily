using Tily.Core.Git;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class GitChangeScopesTests
{
    private static readonly string Root = Path.Combine(Path.GetTempPath(), "dépôt été");
    private static readonly string GitDirectory = Path.Combine(Root, ".git");
    private static readonly GitWatchPathsModel MainPaths = GitWatchPathsModel.From(new GitLocationModel(Root, GitDirectory, GitDirectory));

    [Theory]
    [InlineData("src/Program.cs", GitChangeScope.WorkingTree)]
    [InlineData("README.md", GitChangeScope.WorkingTree)]
    [InlineData("node_modules/react/index.js", GitChangeScope.None)]
    [InlineData("desktop/renderer/dist/index.html", GitChangeScope.None)]
    [InlineData("backend/src/Tily.Core/bin/Debug/Tily.Core.dll", GitChangeScope.None)]
    [InlineData("backend/src/Tily.Core/obj/project.assets.json", GitChangeScope.None)]
    [InlineData("site/.next/cache/page.js", GitChangeScope.None)]
    [InlineData("target/release/app", GitChangeScope.None)]
    [InlineData("binaires/outil.sh", GitChangeScope.WorkingTree)]
    public void Of_WhenPathInWorkingTree_ThenIgnoresOnlyBuildOutputs(string relative, GitChangeScope expected)
    {
        var scope = GitChangeScopes.Of(InRoot(relative), MainPaths);

        Assert.Equal(expected, scope);
    }

    [Theory]
    [InlineData("index", GitChangeScope.WorkingTree)]
    [InlineData("HEAD", GitChangeScope.Repository)]
    [InlineData("refs/heads/main", GitChangeScope.Repository)]
    [InlineData("packed-refs", GitChangeScope.Repository)]
    [InlineData("MERGE_HEAD", GitChangeScope.Repository)]
    [InlineData("rebase-merge/done", GitChangeScope.Repository)]
    [InlineData("index.lock", GitChangeScope.None)]
    [InlineData("refs/heads/main.lock", GitChangeScope.None)]
    [InlineData("objects/ab/cdef", GitChangeScope.None)]
    [InlineData("logs/HEAD", GitChangeScope.None)]
    [InlineData("FETCH_HEAD", GitChangeScope.None)]
    [InlineData("worktrees/correctif", GitChangeScope.Repository)]
    [InlineData("worktrees/correctif/HEAD", GitChangeScope.Repository)]
    [InlineData("worktrees/correctif/locked", GitChangeScope.Repository)]
    [InlineData("worktrees/correctif/index", GitChangeScope.None)]
    public void Of_WhenPathInGitDirectory_ThenKeepsOnlyStateEntries(string relative, GitChangeScope expected)
    {
        var scope = GitChangeScopes.Of(InGitDirectory(GitDirectory, relative), MainPaths);

        Assert.Equal(expected, scope);
    }

    [Fact]
    public void Of_WhenLinkedWorktreeIndexChanges_ThenWorkingTree()
    {
        var worktreeRoot = Path.Combine(Path.GetTempPath(), "worktree correctif");
        var worktreeGitDirectory = Path.Combine(GitDirectory, "worktrees", "correctif");
        var paths = GitWatchPathsModel.From(new GitLocationModel(worktreeRoot, worktreeGitDirectory, GitDirectory));

        var scope = GitChangeScopes.Of(InGitDirectory(worktreeGitDirectory, "index"), paths);

        Assert.Equal(GitChangeScope.WorkingTree, scope);
    }

    [Fact]
    public void Of_WhenCommonDirectoryRefChangesFromLinkedWorktree_ThenRepository()
    {
        var worktreeRoot = Path.Combine(Path.GetTempPath(), "worktree correctif");
        var worktreeGitDirectory = Path.Combine(GitDirectory, "worktrees", "correctif");
        var paths = GitWatchPathsModel.From(new GitLocationModel(worktreeRoot, worktreeGitDirectory, GitDirectory));

        var scope = GitChangeScopes.Of(InGitDirectory(GitDirectory, "refs/heads/main"), paths);

        Assert.Equal(GitChangeScope.Repository, scope);
    }

    private static string InRoot(string relative) => InGitDirectory(Root, relative);

    private static string InGitDirectory(string directory, string relative) =>
        Path.Combine([directory, .. relative.Split('/')]);
}
