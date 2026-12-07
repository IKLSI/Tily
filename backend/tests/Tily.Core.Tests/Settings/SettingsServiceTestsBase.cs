using Tily.Core.Settings;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Settings;

public abstract class SettingsServiceTestsBase : IDisposable
{
    protected const string ImportFileName = "prefs.json";

    private readonly TemporaryDirectory _directory = new();

    protected string DataDirectory => _directory.Path;

    protected SettingsService NewService() => new(DataDirectory);

    protected string DataFile(params string[] parts) => Path.Combine([DataDirectory, .. parts]);

    protected void WriteDataFile(string fileName, string json) => File.WriteAllText(DataFile(fileName), json);

    protected string WriteImportFile(string json)
    {
        var path = DataFile(ImportFileName);
        File.WriteAllText(path, json);
        return path;
    }

    public void Dispose()
    {
        _directory.Dispose();
        GC.SuppressFinalize(this);
    }
}
