using Tily.Core.Session;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Session;

public sealed class PersistenceSettingsRepositoryTests : IDisposable
{
    private readonly TemporaryDirectory _directory = new();

    [Fact]
    public void Load_WhenNoFile_ThenReturnsDefaultsAndWritesTemplate()
    {
        var repository = new PersistenceSettingsRepository(_directory.Path);

        var settings = repository.Load();

        Assert.Equal(PersistenceSettingsModel.Default, settings);
        Assert.Contains("textIntervalSeconds", File.ReadAllText(repository.FilePath));
    }

    [Fact]
    public void Load_WhenValuesOutOfRange_ThenClampsThem()
    {
        var repository = new PersistenceSettingsRepository(_directory.Path);
        File.WriteAllText(repository.FilePath, """{ "textIntervalSeconds": 1, "linesPerPane": 999999, "maxTextMebibytes": 1 }""");

        var settings = repository.Load();

        Assert.Equal(new PersistenceSettingsModel(PersistenceSettingsModel.MinTextIntervalSeconds, PersistenceSettingsModel.MaxLinesPerPane, PersistenceSettingsModel.MinTextMebibytes), settings);
    }

    [Fact]
    public void Load_WhenInvalidJson_ThenReturnsDefaults()
    {
        var repository = new PersistenceSettingsRepository(_directory.Path);
        File.WriteAllText(repository.FilePath, "{ pas du json");

        Assert.Equal(PersistenceSettingsModel.Default, repository.Load());
    }

    public void Dispose() => _directory.Dispose();
}
