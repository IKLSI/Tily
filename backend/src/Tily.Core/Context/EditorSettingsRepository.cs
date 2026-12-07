using Tily.Core.Session;

namespace Tily.Core.Context;

public sealed record EditorSettingsModel(string Command)
{
    public const string DefaultCommand = "code";
    public static readonly EditorSettingsModel Default = new(DefaultCommand);
}

public sealed class EditorSettingsRepository
{
    public const string FileName = "editor.json";

    private readonly JsonSettingsFile<EditorSettingsModel> _file;

    public EditorSettingsRepository(string directory) => _file = new JsonSettingsFile<EditorSettingsModel>(directory, FileName, EditorSettingsModel.Default, loaded: settings => string.IsNullOrWhiteSpace(settings.Command) ? EditorSettingsModel.Default : settings);

    public string FilePath => _file.FilePath;

    public EditorSettingsModel Load() => _file.Load();

    public void Save(EditorSettingsModel settings) => _file.Save(settings);
}
