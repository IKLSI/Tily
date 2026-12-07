using Tily.Core.Projects;
using Tily.Core.Worktrees;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Projects;

public sealed class ProjectCatalogTests : IDisposable
{
    private readonly TemporaryDirectory _root = new("tily-projects");

    [Fact]
    public void List_WhenRootHasFolders_ThenReturnsFirstLevelSortedWithoutWorktrees()
    {
        Directory.CreateDirectory(Path.Combine(_root.Path, "zeta"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "Alpha", "nested"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "worktrees"));
        File.WriteAllText(Path.Combine(_root.Path, "fichier.txt"), string.Empty);

        var list = ProjectCatalog.List(_root.Path);

        Assert.Null(list.Error);
        Assert.Equal(["Alpha", "zeta"], list.Projects.Select(project => project.Name));
        Assert.Equal(Path.Combine(_root.Path, "Alpha"), list.Projects[0].Path);
    }

    [Fact]
    public void List_WhenWorktreesFolderHasFolders_ThenAppendsThemAsWorktreesAfterProjects()
    {
        Directory.CreateDirectory(Path.Combine(_root.Path, "projet"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "worktrees", "projet-zeta"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "worktrees", "Projet-alpha"));
        File.WriteAllText(Path.Combine(_root.Path, "worktrees", "notes.txt"), string.Empty);

        var list = ProjectCatalog.List(_root.Path);

        Assert.Equal([("projet", false), ("Projet-alpha", true), ("projet-zeta", true)], list.Projects.Select(project => (project.Name, project.Worktree)));
    }

    [Fact]
    public void List_WhenWorktreeListed_ThenPathPointsIntoWorktreesFolder()
    {
        Directory.CreateDirectory(Path.Combine(_root.Path, "worktrees", "projet-branche"));

        var list = ProjectCatalog.List(_root.Path);

        Assert.Equal(Path.Combine(_root.Path, "worktrees", "projet-branche"), Assert.Single(list.Projects).Path);
    }

    [Fact]
    public void List_WhenWorktreeFolderConfigured_ThenListsItAndHidesItFromProjects()
    {
        Directory.CreateDirectory(Path.Combine(_root.Path, "projet"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "arbres", "projet-vue"));

        var list = ProjectCatalog.List(_root.Path, Path.Combine(_root.Path, "arbres"));

        Assert.Equal([("projet", false), ("projet-vue", true)], list.Projects.Select(project => (project.Name, project.Worktree)));
    }

    [Fact]
    public void List_WhenProjectFolderIsProjectItself_ThenKeepsProjectAndListsOnlyLinkedWorktrees()
    {
        var project = Path.Combine(_root.Path, "ASK");
        Directory.CreateDirectory(Path.Combine(project, "app-starter-kit", ".git"));
        Directory.CreateDirectory(Path.Combine(project, "app-starter-kit-test"));
        File.WriteAllText(Path.Combine(project, "app-starter-kit-test", ".git"), "gitdir: ailleurs");

        var list = ProjectCatalog.List(_root.Path, null, [new WorktreeProjectFolderModel(project, project)]);

        Assert.Equal([("ASK", false), ("app-starter-kit-test", true)], list.Projects.Select(entry => (entry.Name, entry.Worktree)));
    }

    [Fact]
    public void List_WhenProjectFolderDedicated_ThenHidesItFromProjectsAndListsItsWorktrees()
    {
        Directory.CreateDirectory(Path.Combine(_root.Path, "projet"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "worktrees", "projet-vue"));
        Directory.CreateDirectory(Path.Combine(_root.Path, "arbres", "projet-api"));
        File.WriteAllText(Path.Combine(_root.Path, "arbres", "projet-api", ".git"), "gitdir: ailleurs");

        var list = ProjectCatalog.List(_root.Path, null, [new WorktreeProjectFolderModel(Path.Combine(_root.Path, "projet"), Path.Combine(_root.Path, "arbres"))]);

        Assert.Equal([("projet", false), ("projet-vue", true), ("projet-api", true)], list.Projects.Select(entry => (entry.Name, entry.Worktree)));
    }

    [Fact]
    public void List_WhenRootMissing_ThenReturnsEmptyWithFrenchError()
    {
        var list = ProjectCatalog.List(_root.Path);

        Assert.Empty(list.Projects);
        Assert.Equal($"Le dossier des projets est introuvable : {_root.Path}", list.Error);
    }

    public void Dispose() => _root.Dispose();
}
