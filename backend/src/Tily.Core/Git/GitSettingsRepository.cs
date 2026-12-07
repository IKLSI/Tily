using Tily.Core.Session;

namespace Tily.Core.Git;

public sealed record GitSettingsModel(bool AutoFetch = true)
{
    public static readonly GitSettingsModel Default = new();
}

public sealed class GitSettingsRepository
{
    public const string FileName = "git.json";

    private readonly JsonSettingsFile<GitSettingsModel> _file;

    public GitSettingsRepository(string directory) => _file = new JsonSettingsFile<GitSettingsModel>(directory, FileName, GitSettingsModel.Default);

    public string FilePath => _file.FilePath;

    public GitSettingsModel Load() => _file.Load();

    public void Save(GitSettingsModel settings) => _file.Save(settings);
}
