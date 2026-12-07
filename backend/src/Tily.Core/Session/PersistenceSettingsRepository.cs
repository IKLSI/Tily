using System.Text.Json;
using System.Text.Json.Serialization;

namespace Tily.Core.Session;

public sealed record PersistenceSettingsModel(int TextIntervalSeconds, int LinesPerPane, int MaxTextMebibytes)
{
    public const int MinTextIntervalSeconds = 5;
    public const int MaxTextIntervalSeconds = 600;
    public const int MinLinesPerPane = 500;
    public const int MaxLinesPerPane = 100_000;
    public const int MinTextMebibytes = 16;
    public const int MaxTextMebibytesLimit = 2048;

    public static readonly PersistenceSettingsModel Default = new(30, 1_000, 256);

    [JsonIgnore]
    public long MaxTextBytes => (long)MaxTextMebibytes * 1024 * 1024;

    public PersistenceSettingsModel Clamped() => new(
        Math.Clamp(TextIntervalSeconds, MinTextIntervalSeconds, MaxTextIntervalSeconds),
        Math.Clamp(LinesPerPane, MinLinesPerPane, MaxLinesPerPane),
        Math.Clamp(MaxTextMebibytes, MinTextMebibytes, MaxTextMebibytesLimit));

    public IReadOnlyList<string> OutOfRangeWarnings() =>
        new[]
        {
            OutOfRange("Sauvegarde du texte (secondes)", TextIntervalSeconds, MinTextIntervalSeconds, MaxTextIntervalSeconds),
            OutOfRange("Lignes conservées par pane", LinesPerPane, MinLinesPerPane, MaxLinesPerPane),
            OutOfRange("Historique global maximal (Mio)", MaxTextMebibytes, MinTextMebibytes, MaxTextMebibytesLimit)
        }.OfType<string>().ToList();

    private static string? OutOfRange(string label, int value, int min, int max) =>
        value < min || value > max ? $"{label} : {value} ramené à {Math.Clamp(value, min, max)} (entre {min} et {max})." : null;
}

public sealed class PersistenceSettingsRepository
{
    public const string FileName = "persistence.json";

    private readonly JsonSettingsFile<PersistenceSettingsModel> _file;

    public PersistenceSettingsRepository(string directory) => _file = new JsonSettingsFile<PersistenceSettingsModel>(directory, FileName, PersistenceSettingsModel.Default, loaded: settings => settings.Clamped(), saved: settings => settings.Clamped());

    public string FilePath => _file.FilePath;

    public PersistenceSettingsModel Load() => _file.Load();

    public void Save(PersistenceSettingsModel settings) => _file.Save(settings);
}
