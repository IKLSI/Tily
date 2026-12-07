using Tily.Core.Shortcuts;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Shortcuts;

public sealed class ShortcutSettingsRepositoryTests : IDisposable
{
    private readonly TemporaryDirectory _directory = new();

    [Fact]
    public void Load_WhenFileMissing_ThenWritesTemplateWithoutBindings()
    {
        var repository = new ShortcutSettingsRepository(_directory.Path);

        repository.Load();

        Assert.Contains("\"bindings\": {}", File.ReadAllText(repository.FilePath));
    }

    [Fact]
    public void Save_WhenReloaded_ThenKeepsChangesAndWritesOnlyDifferences()
    {
        var repository = new ShortcutSettingsRepository(_directory.Path);
        var settings = ShortcutRules.Resolve(new ShortcutSettingsModel
        {
            Leader = "Ctrl+Alt+Space",
            LeaderTimeoutSeconds = 8,
            Bindings = new() { ["splitSideBySide"] = new ShortcutBindingModel("", "S") }
        });

        repository.Save(settings);
        var loaded = repository.Load();

        Assert.Equal(("Ctrl+Alt+Space", 8, new ShortcutBindingModel("", "S"), new ShortcutBindingModel("Ctrl+Shift+T", "T")), (loaded.Leader, loaded.LeaderTimeoutSeconds, loaded.Bindings!["splitSideBySide"], loaded.Bindings["newTab"]));
        Assert.DoesNotContain("newTab", File.ReadAllText(repository.FilePath));
    }

    [Fact]
    public void Load_WhenFileUnreadable_ThenDefaults()
    {
        var repository = new ShortcutSettingsRepository(_directory.Path);
        File.WriteAllText(repository.FilePath, "{ pas du json");

        var settings = repository.Load();

        Assert.Equal(ShortcutCatalog.DefaultLeader, settings.Leader);
    }

    public void Dispose() => _directory.Dispose();
}
