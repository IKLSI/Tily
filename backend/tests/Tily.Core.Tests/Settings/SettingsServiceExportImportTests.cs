using Tily.Core.Session;
using Tily.Core.Settings;
using Xunit;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceExportImportTests : SettingsServiceTestsBase
{
    [Fact]
    public void Export_WhenImportedBack_ThenRoundTripsWithoutTouchingSettingsFiles()
    {
        var service = NewService();
        var settings = new SettingsModel
        {
            Shells = new Dictionary<string, string> { ["bash"] = "/outils/bash" },
            Editor = "subl",
            Persistence = new PersistenceSettingsModel(45, 2000, 64),
            ProjectsRoot = DataDirectory
        };
        var exportPath = DataFile("export", ImportFileName);
        Directory.CreateDirectory(Path.GetDirectoryName(exportPath)!);

        service.Export(settings, exportPath);
        var result = service.Import(exportPath);

        Assert.Null(result.Error);
        Assert.Equal(settings.Shells, result.Settings!.Shells);
        Assert.Equal("subl", result.Settings.Editor);
        Assert.Equal(new PersistenceSettingsModel(45, 2000, 64), result.Settings.Persistence);
        Assert.Equal(DataDirectory, result.Settings.ProjectsRoot);
        Assert.Empty(Directory.GetFiles(DataDirectory, "*.json"));
    }

    [Fact]
    public void Import_WhenVersionUnsupported_ThenRefuses()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 2, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Null(result.Settings);
        Assert.Equal("Version de préférences non prise en charge : 2 (attendue : 1).", result.Error);
    }

    [Fact]
    public void Import_WhenKeyMissing_ThenRefuses()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Equal("Le fichier de préférences est incomplet : clé « persistence » absente.", result.Error);
    }

    [Fact]
    public void Import_WhenPersistenceOutOfRange_ThenClampsValues()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 3000, \"linesPerPane\": 100, \"maxTextMebibytes\": 64 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Equal(new PersistenceSettingsModel(600, 500, 64), result.Settings!.Persistence);
    }

    [Fact]
    public void Import_WhenPersistenceOutOfRange_ThenWarnsForEachClampedValue()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 3000, \"linesPerPane\": 100, \"maxTextMebibytes\": 64 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Equal(
            [
                "Sauvegarde du texte (secondes) : 3000 ramené à 600 (entre 5 et 600).",
                "Lignes conservées par pane : 100 ramené à 500 (entre 500 et 100000)."
            ],
            result.Warnings);
    }

    [Fact]
    public void Import_WhenPersistenceWithinBounds_ThenReportsNoWarning()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Empty(result.Warnings);
    }

    [Fact]
    public void Import_WhenJsonInvalid_ThenRefuses()
    {
        var service = NewService();
        var path = WriteImportFile("{ version: ");

        var result = service.Import(path);

        Assert.Null(result.Settings);
        Assert.StartsWith("Le fichier de préférences est illisible", result.Error);
    }

}
