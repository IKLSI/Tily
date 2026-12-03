using System.Text.Json;
using Tily.Core.Session;

namespace Tily.Core.Terminal;

public sealed record TerminalSettingsModel(bool NonPersistentBuildServers = false)
{
    public static readonly TerminalSettingsModel Default = new();

    public IReadOnlyDictionary<string, string> BuildEnvironment() =>
        NonPersistentBuildServers
            ? new Dictionary<string, string>
            {
                ["MSBUILDDISABLENODEREUSE"] = "1",
                ["DOTNET_CLI_USE_MSBUILD_SERVER"] = "0",
                ["UseSharedCompilation"] = "false"
            }
            : new Dictionary<string, string>();
}

public sealed class TerminalSettingsRepository
{
    public const string FileName = "terminal.json";

    private readonly string _filePath;

    public TerminalSettingsRepository(string directory)
    {
        Directory.CreateDirectory(directory);
        _filePath = Path.Combine(directory, FileName);
    }

    public string FilePath => _filePath;

    public TerminalSettingsModel Load()
    {
        if (!File.Exists(_filePath))
        {
            Save(TerminalSettingsModel.Default);
            return TerminalSettingsModel.Default;
        }

        try
        {
            return JsonSerializer.Deserialize<TerminalSettingsModel>(File.ReadAllText(_filePath), SessionRepository.JsonOptions) ?? TerminalSettingsModel.Default;
        }
        catch (JsonException)
        {
            return TerminalSettingsModel.Default;
        }
    }

    public void Save(TerminalSettingsModel settings) => AtomicFile.Write(_filePath, JsonSerializer.Serialize(settings, SessionRepository.JsonOptions));
}
