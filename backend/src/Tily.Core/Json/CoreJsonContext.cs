using System.Text.Json.Serialization;
using Tily.Core.Agents;
using Tily.Core.Context;
using Tily.Core.Git;
using Tily.Core.Projects;
using Tily.Core.Session;
using Tily.Core.Settings;
using Tily.Core.Shortcuts;
using Tily.Core.Terminal;
using Tily.Core.Updates;
using Tily.Core.Worktrees;

namespace Tily.Core.Json;

[JsonSourceGenerationOptions(
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    PropertyNameCaseInsensitive = true,
    WriteIndented = true,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
[JsonSerializable(typeof(SessionModel))]
[JsonSerializable(typeof(PreferencesDocumentModel))]
[JsonSerializable(typeof(AgentStateFileModel))]
[JsonSerializable(typeof(PreviewRequestFileModel))]
[JsonSerializable(typeof(WorktreeProjectsModel))]
[JsonSerializable(typeof(Dictionary<string, string>))]
[JsonSerializable(typeof(NotificationSettingsModel))]
[JsonSerializable(typeof(EditorSettingsModel))]
[JsonSerializable(typeof(GitSettingsModel))]
[JsonSerializable(typeof(ProjectsSettingsModel))]
[JsonSerializable(typeof(PersistenceSettingsModel))]
[JsonSerializable(typeof(AppearanceSettingsModel))]
[JsonSerializable(typeof(ShortcutSettingsModel))]
[JsonSerializable(typeof(TerminalSettingsModel))]
[JsonSerializable(typeof(UpdateSettingsModel))]
public sealed partial class CoreJsonContext : JsonSerializerContext;
