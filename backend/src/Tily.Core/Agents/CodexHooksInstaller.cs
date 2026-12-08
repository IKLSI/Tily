using System.Text.Json.Nodes;
using Tily.Core.Mcp;

namespace Tily.Core.Agents;

public sealed class CodexHooksInstaller
{
    public const string Agent = "codex";
    public static readonly IReadOnlyList<string> Events = ["SessionStart", "UserPromptSubmit", "PostToolUse", "PermissionRequest", "Stop", "Interrupt", "SessionEnd"];
    private const int HookTimeoutSeconds = 5;
    private static readonly string CommandSuffix = $" {ClaudeHooksInstaller.HookArgument} {Agent}";

    private readonly string _command;

    public CodexHooksInstaller(string executablePath, string? hooksFile = null)
    {
        _command = $"{ShellQuoted(executablePath)}{CommandSuffix}";
        HooksFile = hooksFile ?? DefaultHooksFile();
    }

    public string HooksFile { get; }

    public static string DefaultHooksFile()
    {
        var codexHome = Environment.GetEnvironmentVariable("CODEX_HOME");
        var folder = string.IsNullOrWhiteSpace(codexHome) ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".codex") : codexHome;
        return Path.Combine(folder, "hooks.json");
    }

    public ClaudeHooksStatusModel Status()
    {
        var hooks = ClaudeJsonFile.Read(HooksFile)["hooks"] as JsonObject;
        var installed = hooks is not null && Events.All(eventName => GroupsOf(hooks, eventName).Any(group => HooksOf(group).Any(hook => AgentHookInput.Text(hook["command"]) == _command)));
        return new ClaudeHooksStatusModel(HooksFile, installed);
    }

    public ClaudeHooksStatusModel Install()
    {
        var root = ClaudeJsonFile.Read(HooksFile);
        var hooks = root["hooks"] as JsonObject ?? new JsonObject();
        root["hooks"] = hooks;
        RemoveTilyGroups(hooks);
        foreach (var eventName in Events)
        {
            var groups = hooks[eventName] as JsonArray ?? new JsonArray();
            hooks[eventName] = groups;
            groups.Add(TilyGroup());
        }

        ClaudeJsonFile.Write(HooksFile, root);
        return new ClaudeHooksStatusModel(HooksFile, true);
    }

    public ClaudeHooksStatusModel Remove()
    {
        var root = ClaudeJsonFile.Read(HooksFile);
        if (root["hooks"] is JsonObject hooks)
        {
            RemoveTilyGroups(hooks);
            if (hooks.Count == 0)
            {
                root.Remove("hooks");
            }

            ClaudeJsonFile.Write(HooksFile, root);
        }

        return new ClaudeHooksStatusModel(HooksFile, false);
    }

    private static void RemoveTilyGroups(JsonObject hooks)
    {
        foreach (var eventName in hooks.Select(pair => pair.Key).ToList())
        {
            if (hooks[eventName] is not JsonArray groups)
            {
                continue;
            }

            foreach (var group in groups.OfType<JsonObject>().Where(group => HooksOf(group).Any(IsTilyHook)).ToList())
            {
                groups.Remove(group);
            }

            if (groups.Count == 0)
            {
                hooks.Remove(eventName);
            }
        }
    }

    private JsonNode TilyGroup() => new JsonObject
    {
        ["hooks"] = new JsonArray(new JsonObject
        {
            ["type"] = "command",
            ["command"] = _command,
            ["timeout"] = HookTimeoutSeconds
        })
    };

    private static IEnumerable<JsonObject> GroupsOf(JsonObject hooks, string eventName) =>
        (hooks[eventName] as JsonArray)?.OfType<JsonObject>() ?? [];

    private static IEnumerable<JsonObject> HooksOf(JsonObject group) =>
        (group["hooks"] as JsonArray)?.OfType<JsonObject>() ?? [];

    private static bool IsTilyHook(JsonObject hook) =>
        AgentHookInput.Text(hook["command"]) is { } command
        && command.EndsWith(CommandSuffix, StringComparison.Ordinal)
        && McpExecutable.IsCommand(command[..^CommandSuffix.Length].Trim('\''));

    private static string ShellQuoted(string path) => $"'{path.Replace("'", "'\\''", StringComparison.Ordinal)}'";
}
