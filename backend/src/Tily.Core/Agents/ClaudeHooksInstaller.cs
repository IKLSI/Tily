using System.Text.Json.Nodes;
using Tily.Core.Mcp;

namespace Tily.Core.Agents;

public sealed record ClaudeHooksStatusModel(string SettingsFile, bool Installed);

public sealed record ClaudeHookGroupModel(string? Matcher, string? Condition);

public sealed class ClaudeHooksInstaller
{
    public static readonly IReadOnlyList<string> Events = ["SessionStart", "UserPromptSubmit", "PreToolUse", "PostToolUse", "PermissionRequest", "Notification", "Stop", "StopFailure", "SessionEnd"];
    public const string PreviewCommandCondition = "Bash(open *)";
    public const string HookArgument = "hook";
    private static readonly ClaudeHookGroupModel[] DefaultGroups = [new(null, null)];
    private static readonly Dictionary<string, ClaudeHookGroupModel[]> Groups = new()
    {
        ["PreToolUse"] = [new("AskUserQuestion", null), new("Bash", PreviewCommandCondition)]
    };
    private const int HookTimeoutSeconds = 5;

    private readonly string _executablePath;

    public ClaudeHooksInstaller(string executablePath, string? settingsFile = null)
    {
        _executablePath = executablePath;
        SettingsFile = settingsFile ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".claude", "settings.json");
    }

    public string SettingsFile { get; }

    public ClaudeHooksStatusModel Status()
    {
        var root = ClaudeJsonFile.Read(SettingsFile);
        var hooks = root["hooks"] as JsonObject;
        var installed = hooks is not null && Events.All(eventName => GroupsFor(eventName).All(expected => GroupsOf(hooks, eventName).Any(group => IsTilyGroup(group) && Matches(group, expected))));
        return new ClaudeHooksStatusModel(SettingsFile, installed);
    }

    public ClaudeHooksStatusModel Install()
    {
        var root = ClaudeJsonFile.Read(SettingsFile);
        var hooks = root["hooks"] as JsonObject ?? new JsonObject();
        root["hooks"] = hooks;
        foreach (var eventName in Events)
        {
            var groups = hooks[eventName] as JsonArray ?? new JsonArray();
            hooks[eventName] = groups;
            foreach (var group in groups.OfType<JsonObject>().Where(IsTilyGroup).ToList())
            {
                groups.Remove(group);
            }

            foreach (var expected in GroupsFor(eventName))
            {
                groups.Add(TilyGroup(expected));
            }
        }

        foreach (var eventName in hooks.Select(pair => pair.Key).Where(eventName => !Events.Contains(eventName)).ToList())
        {
            if (hooks[eventName] is not JsonArray obsolete)
            {
                continue;
            }

            foreach (var group in obsolete.OfType<JsonObject>().Where(IsTilyGroup).ToList())
            {
                obsolete.Remove(group);
            }

            if (obsolete.Count == 0)
            {
                hooks.Remove(eventName);
            }
        }

        ClaudeJsonFile.Write(SettingsFile, root);
        return new ClaudeHooksStatusModel(SettingsFile, true);
    }

    public bool RemoveIfPresent()
    {
        var root = ClaudeJsonFile.Read(SettingsFile);
        var present = root["hooks"] is JsonObject hooks && hooks.Select(pair => pair.Key).ToList().Any(eventName => GroupsOf(hooks, eventName).Any(IsTilyGroup));
        if (present)
        {
            Remove();
        }

        return present;
    }

    public ClaudeHooksStatusModel Remove()
    {
        var root = ClaudeJsonFile.Read(SettingsFile);
        if (root["hooks"] is JsonObject hooks)
        {
            foreach (var eventName in hooks.Select(pair => pair.Key).ToList())
            {
                var groups = hooks[eventName] as JsonArray;
                if (groups is null)
                {
                    continue;
                }

                foreach (var group in groups.OfType<JsonObject>().Where(IsTilyGroup).ToList())
                {
                    groups.Remove(group);
                }

                if (groups.Count == 0)
                {
                    hooks.Remove(eventName);
                }
            }

            if (hooks.Count == 0)
            {
                root.Remove("hooks");
            }

            ClaudeJsonFile.Write(SettingsFile, root);
        }

        return new ClaudeHooksStatusModel(SettingsFile, false);
    }

    private static ClaudeHookGroupModel[] GroupsFor(string eventName) =>
        Groups.GetValueOrDefault(eventName) ?? DefaultGroups;

    private JsonObject TilyGroup(ClaudeHookGroupModel expected)
    {
        var group = new JsonObject();
        if (expected.Matcher is not null)
        {
            group["matcher"] = expected.Matcher;
        }

        var hook = new JsonObject
        {
            ["type"] = "command",
            ["command"] = _executablePath,
            ["args"] = new JsonArray(HookArgument),
            ["timeout"] = HookTimeoutSeconds
        };
        if (expected.Condition is not null)
        {
            hook["if"] = expected.Condition;
        }

        group["hooks"] = new JsonArray(hook);
        return group;
    }

    private static bool Matches(JsonObject group, ClaudeHookGroupModel expected) =>
        AgentHookInput.Text(group["matcher"]) == expected.Matcher
        && (group["hooks"] as JsonArray)?.OfType<JsonObject>().Any(hook => IsTilyHook(hook) && AgentHookInput.Text(hook["if"]) == expected.Condition) == true;

    private static IEnumerable<JsonObject> GroupsOf(JsonObject hooks, string eventName) =>
        (hooks[eventName] as JsonArray)?.OfType<JsonObject>() ?? [];

    private static bool IsTilyGroup(JsonObject group) =>
        (group["hooks"] as JsonArray)?.OfType<JsonObject>().Any(IsTilyHook) == true;

    private static bool IsTilyHook(JsonObject hook) =>
        AgentHookInput.Text(hook["command"]) is { } command
        && McpExecutable.IsCommand(command)
        && hook["args"] is JsonArray { Count: 1 } arguments
        && AgentHookInput.Text(arguments[0]) == HookArgument;
}
