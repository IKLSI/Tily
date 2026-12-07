using Tily.Core.Worktrees;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceWorktreesTests : SettingsServiceTestsBase
{
    [Fact]
    public void Import_WhenWorktreesMissing_ThenUsesDefaults()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Equal(WorktreeSettingsModel.Default, result.Settings!.Worktrees);
    }

    [MacFact]
    public void Save_WhenReloaded_ThenKeepsWorktreeSettingsInProjectsFile()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Worktrees = new WorktreeSettingsModel(" /wt ", " main ");

        service.Save(settings);

        Assert.Equal(new WorktreeSettingsModel("/wt", "main"), service.Load().Worktrees);
    }

    [MacFact]
    public void RememberWorktreeFolder_WhenReloaded_ThenKeepsItWithoutTouchingOtherSettings()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Worktrees = new WorktreeSettingsModel("/wt", "main");
        service.Save(settings);

        service.RememberWorktreeFolder(settings, "/Projets/tily", "/arbres");

        var loaded = service.Load();
        Assert.Equal(("/wt", "main"), (loaded.Worktrees.Folder, loaded.Worktrees.DefaultBase));
        Assert.Equal(new WorktreeProjectFolderModel("/Projets/tily", "/arbres"), Assert.Single(loaded.WorktreeFolders));
        Assert.Equal("/arbres", settings.WorktreeFolderOf("/projets/TILY/"));
    }

    [MacFact]
    public void RememberWorktreeFolder_WhenFolderIsDefault_ThenForgetsProjectFolder()
    {
        var service = NewService();
        var settings = service.Load();
        settings.ProjectsRoot = "/Projets";
        service.RememberWorktreeFolder(settings, "/Projets/tily", "/arbres");

        service.RememberWorktreeFolder(settings, "/Projets/tily", "/Projets/worktrees/");

        Assert.Empty(service.Load().WorktreeFolders);
    }

    [MacFact]
    public void Save_WhenProjectFolderRemoved_ThenForgetsItButKeepsRepository()
    {
        var service = NewService();
        var projects = new WorktreeProjectsRepository(DataDirectory);
        projects.SaveRepository("/Projets/tily", "/Projets/tily/app");
        var settings = service.Load();
        service.RememberWorktreeFolder(settings, "/Projets/tily", "/arbres");

        settings.WorktreeFolders = [];
        service.Save(settings);

        Assert.Empty(service.Load().WorktreeFolders);
        Assert.Equal("/Projets/tily/app", projects.RepositoryOf("/Projets/tily"));
    }

    [MacFact]
    public void Save_WhenProjectFolderRelative_ThenRefusesInFrench()
    {
        var service = NewService();
        var settings = service.Load();
        settings.WorktreeFolders = [new WorktreeProjectFolderModel("/Projets/tily", "relatif")];

        var result = service.Save(settings);

        Assert.Equal("Le dossier des worktrees de /Projets/tily doit être un chemin absolu : relatif", result.Error);
    }

    [Fact]
    public void Save_WhenWorktreeFolderRelative_ThenRefuses()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Worktrees = new WorktreeSettingsModel("relatif", "develop");

        var result = service.Save(settings);

        Assert.Equal("Le dossier des worktrees doit être un chemin absolu : relatif", result.Error);
    }

}
