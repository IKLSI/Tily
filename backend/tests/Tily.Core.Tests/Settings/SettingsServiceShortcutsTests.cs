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
}
