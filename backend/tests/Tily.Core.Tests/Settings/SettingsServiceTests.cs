using Tily.Core.Agents;
using Tily.Core.Git;
using Tily.Core.Session;
using Tily.Core.Settings;
using Tily.Core.Terminal;
using Tily.Core.Updates;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceTests : SettingsServiceTestsBase
{
    [Fact]
    public void Load_WhenNoFiles_ThenReturnsDefaultsAndWritesTemplates()
    {
        var service = NewService();

        var settings = service.Load();

        Assert.Equal("code", settings.Editor);
        Assert.Equal(PersistenceSettingsModel.Default, settings.Persistence);
        Assert.Equal(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Developer"), settings.ProjectsRoot);
        Assert.Equal(NotificationSettingsModel.Default, settings.Notifications);
        Assert.Equal(GitSettingsModel.Default, settings.Git);
        Assert.Equal(AppearanceSettingsModel.Default, settings.Appearance);
        Assert.Equal(10, Directory.GetFiles(DataDirectory, "*.json").Length);
    }

    [Fact]
    public void Save_WhenReloaded_ThenRoundTripsEveryFile()
    {
        var service = NewService();
        var settings = new SettingsModel
        {
            Shells = new Dictionary<string, string> { ["bash"] = "/outils/bash", ["zsh"] = "  " },
            Editor = " subl ",
            Persistence = new PersistenceSettingsModel(60, 5000, 128),
            ProjectsRoot = DataDirectory,
            Notifications = new NotificationSettingsModel(false, "ping", true)
        };

        var result = service.Save(settings);
        var loaded = service.Load();

        Assert.True(result.IsValid);
        Assert.Equal(new Dictionary<string, string> { ["bash"] = "/outils/bash" }, loaded.Shells);
        Assert.Equal("subl", loaded.Editor);
        Assert.Equal(new PersistenceSettingsModel(60, 5000, 128), loaded.Persistence);
        Assert.Equal(DataDirectory, loaded.ProjectsRoot);
        Assert.Equal(new NotificationSettingsModel(false, "Ping", true), loaded.Notifications);
    }

    [Fact]
    public void Save_WhenShellUnknown_ThenRefusesWithoutWriting()
    {
        var service = NewService();
        var settings = new SettingsModel { Shells = new Dictionary<string, string> { ["cmd"] = "/cmd.exe" } };

        var result = service.Save(settings);

        Assert.False(result.IsValid);
        Assert.Equal("Shell inconnu : cmd", result.Error);
        Assert.Empty(Directory.GetFiles(DataDirectory, "*.json"));
    }

    [Fact]
    public void Save_WhenProjectsRootRelative_ThenRefuses()
    {
        var service = NewService();

        var result = service.Save(new SettingsModel { ProjectsRoot = "Projets" });

        Assert.False(result.IsValid);
        Assert.Contains("chemin absolu", result.Error);
    }

    [Fact]
    public void Snapshot_WhenPathsMissing_ThenWarnsWithoutFailing()
    {
        var service = NewService();
        var settings = new SettingsModel
        {
            Shells = new Dictionary<string, string> { ["bash"] = "/introuvable/bash" },
            ProjectsRoot = "/introuvable/projets"
        };

        var snapshot = service.Snapshot(settings);

        Assert.False(snapshot.Shells.Single(shell => shell.Id == "bash").Available);
        Assert.Contains(snapshot.Warnings, warning => warning.Contains("/introuvable/bash"));
        Assert.Contains(snapshot.Warnings, warning => warning.Contains("/introuvable/projets"));
        Assert.Equal(10, snapshot.Files.Count);
    }

    [Fact]
    public void Import_WhenUpdatesMissing_ThenKeepsAutomaticCheck()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Equal(UpdateSettingsModel.Default, result.Settings!.Updates);
    }

    [MacFact]
    public void Save_WhenReloaded_ThenKeepsAutomaticCheckDisabled()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Updates = new UpdateSettingsModel(false);

        service.Save(settings);

        Assert.False(service.Load().Updates.AutoCheck);
    }

    [MacFact]
    public void Save_WhenReloaded_ThenKeepsNonPersistentBuildServers()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Terminal = new TerminalSettingsModel(true);

        service.Save(settings);

        Assert.True(service.Load().Terminal.NonPersistentBuildServers);
    }

    [Fact]
    public void BuildEnvironment_WhenEnabled_ThenDisablesBuildServers()
    {
        var enabled = new TerminalSettingsModel(true).BuildEnvironment();

        Assert.Equal(("1", "0", "false", 0), (enabled["MSBUILDDISABLENODEREUSE"], enabled["DOTNET_CLI_USE_MSBUILD_SERVER"], enabled["UseSharedCompilation"], TerminalSettingsModel.Default.BuildEnvironment().Count));
    }

    [Fact]
    public void Load_WhenUpdatesFileEmptyObject_ThenChecksAutomatically()
    {
        var service = NewService();
        WriteDataFile(UpdateSettingsRepository.FileName, "{}");

        var settings = service.Load();

        Assert.True(settings.Updates.AutoCheck);
    }

}
