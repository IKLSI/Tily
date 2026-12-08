using System.Text.Json.Serialization;
using Tily.Core.Appearance;
using Tily.Core.Session;
using Tily.Core.Settings;
using Tily.Core.Shell;
using Tily.Core.Shortcuts;

namespace Tily.Host.Bridge;

public sealed record AgentsDescriptionModel(string Script, string StateDirectory, string SettingsFile, bool HooksInstalled, string CodexHooksFile, bool CodexHooksInstalled);

public sealed record McpDescriptionModel(string ConfigFile, string Executable, bool Available, bool Installed, string? Command, bool Listening, string? Error);

public sealed record AppearanceHelloModel(SerializedJson State, IReadOnlyList<AccentPresetModel> AccentPresets);

public sealed record SettingsResultMessage(
    SettingsModel Settings,
    IReadOnlyList<ShellSettingModel> ShellSettings,
    IReadOnlyDictionary<string, string> Files,
    IReadOnlyList<string> Warnings,
    IReadOnlyList<ShellProfileModel> Shells,
    PersistenceSettingsModel Persistence,
    AgentsDescriptionModel Agents,
    McpDescriptionModel Mcp,
    ShortcutSettingsModel ShortcutDefaults,
    bool Saved) : IBridgeMessage
{
    public string Type => "settings.result";
}

public sealed record SettingsImportedMessage(SettingsModel Settings, string Path, IReadOnlyList<string> Warnings) : IBridgeMessage
{
    public string Type => "settings.imported";
}

public sealed record AppearanceChangedMessage(int FontSize) : IBridgeMessage
{
    public string Type => "appearance.changed";
}

public sealed record AppearanceThemeMessage(SerializedJson State) : IBridgeMessage
{
    public string Type => "appearance.theme";
}

public sealed record AppearanceProjectsResolvedMessage(SerializedJson Projects) : IBridgeMessage
{
    public string Type => "appearance.projectsResolved";
}

public sealed record AppHelloMessage(
    string Version,
    SessionModel Session,
    IReadOnlyList<ShellProfileModel> Shells,
    string Home,
    Dictionary<string, string> Text,
    PersistenceSettingsModel Persistence,
    AppearanceSettingsModel Appearance,
    AppearanceHelloModel Theme,
    ShortcutSettingsModel Shortcuts) : IBridgeMessage
{
    public string Type => "app.hello";
}

public sealed record SessionSaveFailedMessage : IBridgeMessage
{
    public string Type => "session.saveFailed";
}

[JsonSerializable(typeof(SettingsResultMessage))]
[JsonSerializable(typeof(SettingsImportedMessage))]
[JsonSerializable(typeof(AppearanceChangedMessage))]
[JsonSerializable(typeof(AppearanceThemeMessage))]
[JsonSerializable(typeof(AppearanceProjectsResolvedMessage))]
[JsonSerializable(typeof(AppHelloMessage))]
[JsonSerializable(typeof(SessionSaveFailedMessage))]
[JsonSerializable(typeof(AppearanceStateModel))]
[JsonSerializable(typeof(IReadOnlyList<FolderProjectModel>))]
public sealed partial class SettingsJsonContext : JsonSerializerContext;
