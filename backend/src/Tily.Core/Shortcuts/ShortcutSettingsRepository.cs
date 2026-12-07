using Tily.Core.Session;

namespace Tily.Core.Shortcuts;

public sealed class ShortcutSettingsRepository
{
    public const string FileName = "shortcuts.json";

    private readonly JsonSettingsFile<ShortcutSettingsModel> _file;

    public ShortcutSettingsRepository(string directory) =>
        _file = new JsonSettingsFile<ShortcutSettingsModel>(directory, FileName, ShortcutSettingsModel.Default, ShortcutRules.Resolve, ShortcutRules.Overrides);

    public string FilePath => _file.FilePath;

    public ShortcutSettingsModel Load() => _file.Load();

    public void Save(ShortcutSettingsModel settings) => _file.Save(settings);
}
