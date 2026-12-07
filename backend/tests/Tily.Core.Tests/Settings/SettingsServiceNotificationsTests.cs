using Tily.Core.Agents;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Settings;

public sealed class SettingsServiceNotificationsTests : SettingsServiceTestsBase
{
    [Fact]
    public void Load_WhenNotificationSoundUnknown_ThenFallsBackToDefaultSound()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"systemNotification\": false, \"sound\": \"Klaxon\", \"dockBounce\": false }");

        var settings = service.Load();

        Assert.Equal(new NotificationSettingsModel(false, NotificationSettingsModel.DefaultSound, false), settings.Notifications);
    }

    [MacFact]
    public void Load_WhenNotificationFileUnreadable_ThenUsesDefaults()
    {
        var service = NewService();
        var path = DataFile(NotificationSettingsRepository.FileName);
        File.WriteAllText(path, "{ \"sound\": \"Ping\" }");
        File.SetUnixFileMode(path, UnixFileMode.None);

        try
        {
            Assert.Equal(NotificationSettingsModel.Default, service.Load().Notifications);
        }
        finally
        {
            File.SetUnixFileMode(path, UnixFileMode.UserRead | UnixFileMode.UserWrite);
        }
    }

    [Fact]
    public void Load_WhenNotificationFlagsMissing_ThenBothEnabled()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"sound\": \"Ping\" }");

        var settings = service.Load();

        Assert.True(settings.Notifications.SystemNotification);
        Assert.True(settings.Notifications.DockBounce);
    }

    [MacFact]
    public void Save_WhenNotificationsSaved_ThenWritesTheirValues()
    {
        var service = NewService();
        var settings = service.Load();
        settings.ProjectsRoot = DataDirectory;
        settings.Notifications = new NotificationSettingsModel(false, "Ping", false);

        service.Save(settings);
        var written = File.ReadAllText(DataFile(NotificationSettingsRepository.FileName));

        Assert.Contains("\"systemNotification\": false", written);
        Assert.Contains("\"dockBounce\": false", written);
    }

    [Fact]
    public void Load_WhenNotificationFileHasNoEffects_ThenUsesDisabledDefaultEffects()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"systemNotification\": true }");

        var settings = service.Load();

        Assert.Equal(AttentionEffectModel.DefaultDone, settings.Notifications.DoneEffect);
        Assert.Equal(AttentionEffectModel.DefaultWaiting, settings.Notifications.WaitingEffect);
        Assert.False(settings.Notifications.DoneEffect.Enabled);
    }

    [MacFact]
    public void Save_WhenEffectsAreValid_ThenRoundTripsThemNormalized()
    {
        var service = NewService();
        var settings = service.Load();
        settings.ProjectsRoot = DataDirectory;
        settings.Notifications = settings.Notifications with { DoneEffect = new AttentionEffectModel(true, "PILL", "#ABC"), WaitingEffect = new AttentionEffectModel(true, "confetti", "#112233") };

        service.Save(settings);
        var loaded = service.Load();

        Assert.Equal(new AttentionEffectModel(true, "pill", "#aabbcc"), loaded.Notifications.DoneEffect);
        Assert.Equal(new AttentionEffectModel(true, "confetti", "#112233"), loaded.Notifications.WaitingEffect);
    }

    [Fact]
    public void Load_WhenEffectOrColorInvalid_ThenFallsBackToDefaults()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"doneEffect\": { \"enabled\": true, \"effect\": \"inconnu\", \"color\": \"rouge\" } }");

        var settings = service.Load();

        Assert.Equal(new AttentionEffectModel(true, AttentionEffectModel.DefaultDone.Effect, AttentionEffectModel.DefaultDone.Color), settings.Notifications.DoneEffect);
    }

    [MacFact]
    public void Load_WhenNotificationSoundIsWavPath_ThenKeepsItAndWarnsIfMissing()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"systemNotification\": true, \"sound\": \"/Sons/ding.WAV\", \"dockBounce\": true }");

        var settings = service.Load();
        var snapshot = service.Snapshot(settings);

        Assert.Equal("/Sons/ding.WAV", settings.Notifications.Sound);
        Assert.Contains(snapshot.Warnings, warning => warning.Contains("/Sons/ding.WAV"));
    }

    [Fact]
    public void Load_WhenDoneSettingsMissing_ThenNotifiesDoneWithDistinctSound()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"systemNotification\": true, \"sound\": \"Notification.Default\", \"dockBounce\": true }");

        var settings = service.Load();

        Assert.Equal(new NotificationSettingsModel(true, NotificationSettingsModel.DefaultSound, true, true, NotificationSettingsModel.DefaultDoneSound), settings.Notifications);
    }

    [Fact]
    public void Load_WhenDoneSoundUnknown_ThenFallsBackToDefaultDoneSound()
    {
        var service = NewService();
        WriteDataFile(NotificationSettingsRepository.FileName, "{ \"systemNotification\": true, \"sound\": \"none\", \"dockBounce\": true, \"notifyDone\": false, \"doneSound\": \"Klaxon\" }");

        var settings = service.Load();

        Assert.Equal(new NotificationSettingsModel(true, NotificationSettingsModel.NoSound, true, false, NotificationSettingsModel.DefaultDoneSound), settings.Notifications);
    }

    [Fact]
    public void Import_WhenNotificationsMissing_ThenUsesDefaults()
    {
        var service = NewService();
        var path = WriteImportFile("{ \"version\": 1, \"shells\": {}, \"editor\": \"code\", \"persistence\": { \"textIntervalSeconds\": 30, \"linesPerPane\": 1000, \"maxTextMebibytes\": 32 }, \"projectsRoot\": \"/Users/moi/Projets\" }");

        var result = service.Import(path);

        Assert.Null(result.Error);
        Assert.Equal(NotificationSettingsModel.Default, result.Settings!.Notifications);
    }

}
