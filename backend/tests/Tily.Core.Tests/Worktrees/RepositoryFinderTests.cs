using Tily.Core.Worktrees;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Worktrees;

public sealed class RepositoryFinderTests : IDisposable
{
    private readonly TemporaryDirectory _project = new("tily-dépôts", "App Starter Kit");

    [Fact]
    public void Find_WhenProjectContainsNestedRepository_ThenReturnsIt()
    {
        var repository = Repository("app-starter-kit");

        var found = RepositoryFinder.Find(_project.Path);

        Assert.Equal([repository], found);
    }

    [Fact]
    public void Find_WhenProjectIsRepository_ThenDoesNotLookInside()
    {
        var project = Repository(string.Empty);
        Repository("interne");

        var found = RepositoryFinder.Find(_project.Path);

        Assert.Equal([project], found);
    }

    [Fact]
    public void Find_WhenRepositoriesAtSeveralDepths_ThenOrdersBreadthFirst()
    {
        var deep = Repository(Path.Combine("a", "profond"));
        var shallow = Repository("z-proche");

        var found = RepositoryFinder.Find(_project.Path);

        Assert.Equal([shallow, deep], found);
    }

    [Fact]
    public void Find_WhenRepositoryBeyondMaxDepth_ThenIgnoresIt()
    {
        Repository(Path.Combine("un", "deux", "trois", "quatre"));

        var found = RepositoryFinder.Find(_project.Path);

        Assert.Empty(found);
    }

    [Fact]
    public void Find_WhenRepositoryInSkippedOrDottedFolder_ThenIgnoresIt()
    {
        Repository(Path.Combine("node_modules", "paquet"));
        Repository(Path.Combine(".cache", "copie"));

        var found = RepositoryFinder.Find(_project.Path);

        Assert.Empty(found);
    }

    [Fact]
    public void Find_WhenWorktreeHasGitFile_ThenReturnsIt()
    {
        var worktree = Path.Combine(_project.Path, "worktree");
        Directory.CreateDirectory(worktree);
        File.WriteAllText(Path.Combine(worktree, ".git"), "gitdir: ailleurs");

        var found = RepositoryFinder.Find(_project.Path);

        Assert.Equal([worktree], found);
    }

    public void Dispose() => _project.Dispose();

    private string Repository(string relativePath)
    {
        var folder = WorktreeLister.NormalizePath(Path.Combine(_project.Path, relativePath));
        Directory.CreateDirectory(Path.Combine(folder, ".git"));
        return folder;
    }
}
