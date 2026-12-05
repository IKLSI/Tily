using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Session;

namespace Tily.Core.Agents;

public sealed class AgentHookHandler
{
    private const string Agent = "claude";
    private const int LockAttempts = 50;
    private const int LockRetryMilliseconds = 20;
    private const string WaitingState = "waiting";
    private const string PermissionPrompt = "permission_prompt";
    private static readonly string[] WaitingNotifications = [PermissionPrompt, "elicitation_dialog", "agent_needs_input"];
    private static readonly JsonSerializerOptions OutputOptions = new() { Encoder = SessionRepository.JsonOptions.Encoder };

    private readonly string _paneId;
    private readonly string _dataDirectory;
    private readonly string _home;

    public AgentHookHandler(string paneId, string dataDirectory, string home)
    {
        _paneId = paneId;
        _dataDirectory = dataDirectory;
        _home = home;
    }

    public string StateFile => Path.Combine(_dataDirectory, "agents", _paneId + ".json");

    public string PreviewDirectory => Path.Combine(_dataDirectory, "previews");

    public string? Handle(string input)
    {
        JsonObject hook;
        try
        {
            if (JsonNode.Parse(input) is not JsonObject parsed)
            {
                return null;
            }

            hook = parsed;
        }
        catch (JsonException)
        {
            return null;
        }

        var eventName = AgentHookInput.Text(hook["hook_event_name"]);
        if (eventName == "SessionEnd")
        {
            TryDelete(StateFile);
            return null;
        }

        var toolName = AgentHookInput.Text(hook["tool_name"]);
        if (eventName == "PreToolUse" && toolName == "Bash")
        {
            return PreviewHtml(hook);
        }

        Directory.CreateDirectory(Path.GetDirectoryName(StateFile)!);
        using var stateLock = AcquireLock();
        var current = ReadCurrent();
        var transcriptLines = new Lazy<IReadOnlyList<string>>(() => AgentHookInput.TranscriptLines(hook));
        var state = StateOf(eventName, toolName, hook, current, transcriptLines);
        if (state is null)
        {
            return null;
        }

        var json = new JsonObject { ["agent"] = Agent, ["state"] = state.Value.State, ["message"] = state.Value.Message, ["detail"] = state.Value.Detail };
        AddCompanionFields(json, current, eventName, toolName, transcriptLines);
        AtomicFile.Write(StateFile, json.ToJsonString(OutputOptions));
        return null;
    }

    private FileStream? AcquireLock()
    {
        var path = StateFile + ".lock";
        for (var attempt = 0; attempt < LockAttempts; attempt++)
        {
            try
            {
                return new FileStream(path, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None, 1, FileOptions.DeleteOnClose);
            }
            catch (IOException)
            {
                Thread.Sleep(LockRetryMilliseconds);
            }
        }

        return null;
    }

    private void AddCompanionFields(JsonObject json, JsonObject? current, string? eventName, string? toolName, Lazy<IReadOnlyList<string>> transcriptLines)
    {
        var resetsTurn = eventName is "SessionStart" or "UserPromptSubmit";
        var tool = eventName == "PostToolUse" ? toolName : resetsTurn || eventName == "Stop" ? null : AgentHookInput.Text(current?["tool"]);
        json["tool"] = tool;
        var readsUsage = eventName is "SessionStart" or "UserPromptSubmit" or "PostToolUse" or "Stop";
        var usage = readsUsage ? AgentHookInput.ContextUsageOf(transcriptLines.Value) : null;
        var kept = eventName != "SessionStart" && current?["contextTokens"] is JsonValue previous && previous.TryGetValue<int>(out var previousTokens) ? previousTokens : (int?)null;
        json["contextTokens"] = usage?.Tokens ?? kept;
        json["contextWindow"] = usage is not null ? ContextWindowOf(usage.Model) : eventName == "SessionStart" ? null : current?["contextWindow"]?.DeepClone();
    }

    private int ContextWindowOf(string? transcriptModel) =>
        AgentContextWindow.ForModel(transcriptModel) == AgentContextWindow.Extended ? AgentContextWindow.Extended : AgentContextWindow.ForModel(ConfiguredModel());

    private string? ConfiguredModel()
    {
        try
        {
            var settings = Path.Combine(_home, ".claude", "settings.json");
            return File.Exists(settings) ? AgentHookInput.Text((JsonNode.Parse(File.ReadAllText(settings), documentOptions: new JsonDocumentOptions { CommentHandling = JsonCommentHandling.Skip, AllowTrailingCommas = true }) as JsonObject)?["model"]) : null;
        }
        catch (Exception exception) when (exception is JsonException or IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    private JsonObject? ReadCurrent()
    {
        try
        {
            return File.Exists(StateFile) ? JsonNode.Parse(File.ReadAllText(StateFile)) as JsonObject : null;
        }
        catch (Exception exception) when (exception is JsonException or IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }

    private (string State, string? Message, string? Detail)? StateOf(string? eventName, string? toolName, JsonObject hook, JsonObject? current, Lazy<IReadOnlyList<string>> transcriptLines) => eventName switch
    {
        "SessionStart" => ("unknown", null, null),
        "UserPromptSubmit" or "PostToolUse" => ("working", null, null),
        "PreToolUse" when toolName == "AskUserQuestion" => (WaitingState, AgentHookInput.Question(hook["tool_input"]), null),
        "Stop" => ("done", null, AgentHookInput.LastAssistantText(hook, () => transcriptLines.Value)),
        "StopFailure" => ("error", "Erreur signalée par Claude Code.", null),
        "PermissionRequest" when toolName == "AskUserQuestion" => (WaitingState, AgentHookInput.Question(hook["tool_input"]), null),
        "PermissionRequest" => (WaitingState, $"Autorisation : {toolName}", AgentHookInput.ToolDetail(hook["tool_input"])),
        "Notification" => NotificationState(AgentHookInput.Text(hook["notification_type"]), current),
        _ => null
    };

    private static (string State, string? Message, string? Detail)? NotificationState(string? type, JsonObject? current)
    {
        if (type is null || !WaitingNotifications.Contains(type) || AgentHookInput.Text(current?["state"]) == WaitingState)
        {
            return null;
        }

        return (WaitingState, type == PermissionPrompt ? "Autorisation demandée." : "Saisie attendue.", null);
    }

    private string? PreviewHtml(JsonObject hook)
    {
        var command = AgentHookInput.Text(hook["tool_input"]?["command"]) ?? string.Empty;
        var opening = HtmlOpeningFinder.Find(command, AgentHookInput.Text(hook["cwd"]), _home);
        if (opening is null || (opening.Alone && !opening.Exists))
        {
            return null;
        }

        if (opening.Exists && !TrySubmitPreview(opening.Target!))
        {
            return null;
        }

        var output = new JsonObject
        {
            ["hookSpecificOutput"] = new JsonObject
            {
                ["hookEventName"] = "PreToolUse",
                ["permissionDecision"] = "deny",
                ["permissionDecisionReason"] = ReasonFor(opening)
            }
        };
        return output.ToJsonString(OutputOptions);
    }

    private static string ReasonFor(HtmlOpeningModel opening)
    {
        if (opening.Alone)
        {
            return $"Tily a ouvert {opening.Target} dans son aperçu HTML, à côté du terminal : l’utilisateur le relit dans Tily, inutile de l’ouvrir autrement.";
        }

        if (opening.Exists)
        {
            return $"Tily a ouvert {opening.Target} dans son aperçu HTML, à côté du terminal ; relance le reste de la commande sans ce `open`.";
        }

        var page = opening.Target ?? opening.Path;
        return $"Tily ouvre les pages HTML dans son aperçu, mais {page} est introuvable avant la commande : relance le reste de la commande sans ce `open`, puis lance `open \"{page}\"` seul pour que Tily l’ouvre.";
    }

    private bool TrySubmitPreview(string path)
    {
        try
        {
            Directory.CreateDirectory(PreviewDirectory);
            var name = $"{_paneId}-{Guid.NewGuid():N}";
            var temporary = Path.Combine(PreviewDirectory, name + ".tmp");
            var json = new JsonObject { ["pane"] = _paneId, ["path"] = path };
            File.WriteAllText(temporary, json.ToJsonString(OutputOptions));
            File.Move(temporary, Path.Combine(PreviewDirectory, name + ".json"), true);
            return true;
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            return false;
        }
    }

    private static void TryDelete(string path)
    {
        try
        {
            File.Delete(path);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
        }
    }
}
