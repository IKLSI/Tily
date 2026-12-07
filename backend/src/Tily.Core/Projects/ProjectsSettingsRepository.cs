using Tily.Core.Session;
using Tily.Core.Worktrees;

namespace Tily.Core.Projects;

public sealed record ProjectsSettingsModel(string Root, WorktreeSettingsModel? Worktrees = null)
{
    public static readonly ProjectsSettingsModel Default = new(ProjectCatalog.DefaultRoot, WorktreeSettingsModel.Default);
}

public sealed class ProjectsSettingsRepository
{
    public const string FileName = "projects.json";

    private readonly JsonSettingsFile<ProjectsSettingsModel> _file;

    public ProjectsSettingsRepository(string directory) => _file = new JsonSettingsFile<ProjectsSettingsModel>(directory, FileName, ProjectsSettingsModel.Default, loaded: settings => string.IsNullOrWhiteSpace(settings.Root) ? ProjectsSettingsModel.Default : settings with { Worktrees = (settings.Worktrees ?? WorktreeSettingsModel.Default).Normalized() });

    public string FilePath => _file.FilePath;

    public ProjectsSettingsModel Load() => _file.Load();

    public void Save(ProjectsSettingsModel settings) => _file.Save(settings);
}
