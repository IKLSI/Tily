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

    private readonly JsonSettingsFile<TerminalSettingsModel> _file;

    public TerminalSettingsRepository(string directory) => _file = new JsonSettingsFile<TerminalSettingsModel>(directory, FileName, TerminalSettingsModel.Default);

    public string FilePath => _file.FilePath;

    public TerminalSettingsModel Load() => _file.Load();

    public void Save(TerminalSettingsModel settings) => _file.Save(settings);
}
