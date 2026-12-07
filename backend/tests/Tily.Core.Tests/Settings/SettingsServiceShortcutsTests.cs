using Tily.Core.Settings;
using Tily.Core.Shortcuts;
using Xunit;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceShortcutsTests : SettingsServiceTestsBase
{
    [Fact]
    public void Save_WhenShortcutReserved_ThenRefusesWithoutWritingShortcutsFile()
    {
        var service = NewService();
        var settings = new SettingsModel { ProjectsRoot = DataDirectory, Shortcuts = new ShortcutSettingsModel { Bindings = new() { ["newTab"] = new ShortcutBindingModel(Direct: "Ctrl+Shift+C") } } };

        var result = service.Save(settings);

        Assert.Equal((false, "Ctrl + Maj + C est réservé : il copie la sélection du terminal.", false), (result.IsValid, result.Error, File.Exists(DataFile(ShortcutSettingsRepository.FileName))));
    }

    [Fact]
    public void Export_WhenImportedBack_ThenKeepsShortcuts()
    {
        var service = NewService();
        var shortcuts = ShortcutRules.Resolve(new ShortcutSettingsModel { LeaderTimeoutSeconds = 12, Bindings = new() { ["openBrowser"] = new ShortcutBindingModel(Direct: "Ctrl+Shift+U") } });
        var settings = new SettingsModel { ProjectsRoot = DataDirectory, Shortcuts = shortcuts };
        var exportPath = DataFile(ImportFileName);

        service.Export(settings, exportPath);
        var result = service.Import(exportPath);

        Assert.Equal((12, "Ctrl+Shift+U"), (result.Settings!.Shortcuts.LeaderTimeoutSeconds, result.Settings.Shortcuts.Bindings!["openBrowser"].Direct));
    }

    [Fact]
    public void Import_WhenShortcutsMissing_ThenDefaultShortcuts()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Projets\" }");

        var result = service.Import(path);

        Assert.Equal(new ShortcutBindingModel("Ctrl+Shift+T", "T"), result.Settings!.Shortcuts.Bindings!["newTab"]);
    }
}
