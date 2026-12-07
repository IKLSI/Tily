using Tily.Core.Worktrees;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Worktrees;

public sealed class WorktreeProjectsRepositoryTests : IDisposable
{
    private readonly TemporaryDirectory _directory = new("tily-worktree-projects");

    [Fact]
    public void RepositoryOf_WhenNothingSaved_ThenReturnsNull()
    {
        var repository = new WorktreeProjectsRepository(_directory.Path);

        var stored = repository.RepositoryOf("/Projets/App Starter Kit");

        Assert.Null(stored);
    }

    [MacFact]
    public void SaveRepository_WhenReadAgain_ThenReturnsItWhateverTheCase()
    {
        new WorktreeProjectsRepository(_directory.Path).SaveRepository("/Projets/App Starter Kit/", "/Projets/App Starter Kit/app-starter-kit");

        var stored = new WorktreeProjectsRepository(_directory.Path).RepositoryOf("/projets/app starter kit");

        Assert.Equal("/Projets/App Starter Kit/app-starter-kit", stored);
    }

    [Fact]
    public void RepositoryOf_WhenFileCorrupted_ThenReturnsNull()
    {
        var repository = new WorktreeProjectsRepository(_directory.Path);
        File.WriteAllText(repository.FilePath, "{ illisible");

        var stored = repository.RepositoryOf("/Projets/App Starter Kit");

        Assert.Null(stored);
    }

    [Fact]
    public void SaveRepository_WhenProjectRelative_ThenRefusesInFrench()
    {
        var repository = new WorktreeProjectsRepository(_directory.Path);

        var exception = Assert.Throws<InvalidOperationException>(() => repository.SaveRepository("relatif", "/Projets/dépôt"));

        Assert.StartsWith("Le dossier du projet et celui du dépôt doivent être des chemins absolus", exception.Message);
    }

    [MacFact]
    public void SaveRepository_WhenFolderSaved_ThenKeepsFolder()
    {
        var repository = new WorktreeProjectsRepository(_directory.Path);
        repository.SaveFolders([new WorktreeProjectFolderModel("/Projets/App Starter Kit", "/arbres")]);

        repository.SaveRepository("/Projets/App Starter Kit", "/Projets/App Starter Kit/app");

        Assert.Equal(new WorktreeProjectFolderModel("/Projets/App Starter Kit", "/arbres"), Assert.Single(repository.Folders()));
    }

    public void Dispose() => _directory.Dispose();
}
