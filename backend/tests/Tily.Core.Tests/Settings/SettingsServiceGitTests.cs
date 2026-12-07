using Tily.Core.Git;
using Tily.Core.Settings;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceGitTests : SettingsServiceTestsBase
{
    [MacFact]
    public void Save_WhenReloaded_ThenKeepsGitSettingsInGitFile()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Git = new GitSettingsModel(false);

        service.Save(settings);

        Assert.Equal(new GitSettingsModel(false), service.Load().Git);
    }

    [Fact]
    public void Load_WhenGitFileHasNoAutoFetch_ThenEnablesAutoFetch()
    {
        var service = NewService();
        WriteDataFile(GitSettingsRepository.FileName, "{}");

        var settings = service.Load();

        Assert.True(settings.Git.AutoFetch, "Le fetch automatique est activé par défaut.");
    }

    [Fact]
    public void Import_WhenGitMissing_ThenUsesDefaults()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Equal(GitSettingsModel.Default, result.Settings!.Git);
    }

    [Fact]
    public void Export_WhenImportedBack_ThenKeepsGitSettings()
    {
        var service = NewService();
        var settings = new SettingsModel { ProjectsRoot = DataDirectory, Git = new GitSettingsModel(false) };
        var exportPath = DataFile(ImportFileName);

        service.Export(settings, exportPath);
        var result = service.Import(exportPath);

        Assert.Equal(new GitSettingsModel(false), result.Settings!.Git);
    }

}
