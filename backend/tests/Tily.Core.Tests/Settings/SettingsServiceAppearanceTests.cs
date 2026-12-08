using Tily.Core.Settings;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceAppearanceTests : SettingsServiceTestsBase
{
    [MacFact]
    public void Save_WhenReloaded_ThenKeepsFontSizeClampedInAppearanceFile()
    {
        var service = NewService();
        var settings = service.Load();
        settings.Appearance = new AppearanceSettingsModel(99);

        service.Save(settings);

        Assert.Equal(new AppearanceSettingsModel(AppearanceSettingsModel.MaxFontSize), service.Load().Appearance);
    }

    [Fact]
    public void SaveAppearance_WhenFontSizeTooSmall_ThenWritesOnlyClampedAppearanceFile()
    {
        var service = NewService();

        var saved = service.SaveAppearance(new AppearanceSettingsModel(3));

        Assert.Equal(new AppearanceSettingsModel(AppearanceSettingsModel.MinFontSize), saved);
        Assert.Equal([AppearanceSettingsRepository.FileName], Directory.GetFiles(DataDirectory).Select(Path.GetFileName));
        Assert.Equal(saved, service.Load().Appearance);
    }

    [Fact]
    public void SaveAppearance_WhenReloaded_ThenKeepsColorsNormalized()
    {
        var service = NewService();
        var appearance = (AppearanceSettingsModel.Default with { Accent = "#C98FA5" }).WithProjectColor(@"C:\Files\Projects\tily", "#6FB3B0").WithProjectColor(@"C:\Files\Projectsutre", "bleu");

        service.SaveAppearance(appearance);

        var expected = (AppearanceSettingsModel.Default with { Accent = "#c98fa5" }).WithProjectColor(@"C:\Files\Projects\tily", "#6fb3b0");
        Assert.Equal(expected, service.Load().Appearance);
    }

    [Fact]
    public void Load_WhenAppearanceFileEmptyObject_ThenDefaultFontSize()
    {
        var service = NewService();
        WriteDataFile(AppearanceSettingsRepository.FileName, "{}");

        var settings = service.Load();

        Assert.Equal(AppearanceSettingsModel.DefaultFontSize, settings.Appearance.FontSize);
    }

    [Fact]
    public void Load_WhenAppearanceFileHasOnlyFontSize_ThenDefaultFontFamily()
    {
        var service = NewService();
        WriteDataFile(AppearanceSettingsRepository.FileName, "{ \"fontSize\": 16 }");

        var settings = service.Load();

        Assert.Equal(new AppearanceSettingsModel(16, AppearanceSettingsModel.DefaultFontFamily), settings.Appearance);
    }

    [Theory]
    [InlineData("hack nerd font ", "Hack Nerd Font")]
    [InlineData("Comic Sans MS", AppearanceSettingsModel.DefaultFontFamily)]
    [InlineData("", AppearanceSettingsModel.DefaultFontFamily)]
    public void SaveAppearance_WhenFontFamilyGiven_ThenKeepsKnownFontOrFallsBackToDefault(string fontFamily, string expected)
    {
        var service = NewService();

        var saved = service.SaveAppearance(new AppearanceSettingsModel(14, fontFamily));

        Assert.Equal(expected, saved.FontFamily);
        Assert.Equal(saved, service.Load().Appearance);
    }

}
