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

}
