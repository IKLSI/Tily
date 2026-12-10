using Tily.Core.Session;

namespace Tily.Core.Updates;

public sealed record UpdateSettingsModel(bool AutoCheck = true, bool AutoInstall = false)
{
    public static readonly UpdateSettingsModel Default = new(true, false);
}

public sealed class UpdateSettingsRepository
{
    public const string FileName = "updates.json";

    private readonly JsonSettingsFile<UpdateSettingsModel> _file;

    public UpdateSettingsRepository(string directory) => _file = new JsonSettingsFile<UpdateSettingsModel>(directory, FileName, UpdateSettingsModel.Default);

    public string FilePath => _file.FilePath;

    public UpdateSettingsModel Load() => _file.Load();

    public void Save(UpdateSettingsModel settings) => _file.Save(settings);
}
