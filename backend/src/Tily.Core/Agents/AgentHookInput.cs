using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Session;

namespace Tily.Core.Agents;

public sealed record ContextUsage(int Tokens, string? Model);

public static class AgentHookInput
{
    public const int TranscriptTailLines = 200;
    public const int ContextTailLines = 40;

    private const string AssistantMarker = "\"type\":\"assistant\"";
    private const int ChunkSize = 64 * 1024;
    private const int MaxTailBytes = 256 * 1024;
    private static readonly string[] DetailProperties = ["command", "file_path", "notebook_path", "url", "query", "pattern", "description"];
    private static readonly JsonSerializerOptions CompactOptions = new() { Encoder = SessionRepository.JsonOptions.Encoder };

    public static string? Text(JsonNode? node) =>
        node is JsonValue value && value.TryGetValue<string>(out var text) ? text : null;

    public static string Question(JsonNode? toolInput)
    {
        var question = toolInput?["questions"] is JsonArray { Count: > 0 } questions ? ScalarText(questions[0]?["question"]) : null;
        return string.IsNullOrWhiteSpace(question) ? "Question posée." : question;
    }

    public static string? ToolDetail(JsonNode? toolInput)
    {
        if (toolInput is null)
        {
            return null;
        }

        if (toolInput is JsonObject input)
        {
            foreach (var name in DetailProperties)
            {
                var text = ScalarText(input[name]);
                if (!string.IsNullOrWhiteSpace(text))
                {
                    return text;
                }
            }
        }

        return toolInput.ToJsonString(CompactOptions);
    }

    public static IReadOnlyList<string> TranscriptLines(JsonObject hook)
    {
        var transcript = Text(hook["transcript_path"]);
        return string.IsNullOrWhiteSpace(transcript) || !File.Exists(transcript) ? [] : TryTail(transcript, TranscriptTailLines);
    }

    public static ContextUsage? ContextUsageOf(IReadOnlyList<string> lines)
    {
        for (var index = lines.Count - 1; index >= Math.Max(0, lines.Count - ContextTailLines); index--)
        {
            var usage = UsageOf(TryAssistantEntry(lines[index]));
            if (usage is not null)
            {
                return usage;
            }
        }

        return null;
    }

    public static string? LastAssistantText(JsonObject hook, Func<IReadOnlyList<string>> lines)
    {
        var last = Text(hook["last_assistant_message"]);
        if (!string.IsNullOrWhiteSpace(last))
        {
            return last;
        }

        var transcript = lines();
        for (var index = transcript.Count - 1; index >= 0; index--)
        {
            var texts = AssistantTexts(TryAssistantEntry(transcript[index]));
            if (texts.Count > 0)
            {
                return string.Join(' ', texts);
            }
        }

        return null;
    }

    private static IReadOnlyList<string> TryTail(string path, int count)
    {
        try
        {
            return TailLines(path, count);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            return [];
        }
    }

    private static JsonObject? TryAssistantEntry(string line)
    {
        if (!line.Contains(AssistantMarker, StringComparison.Ordinal))
        {
            return null;
        }

        JsonObject? entry;
        try
        {
            entry = JsonNode.Parse(line) as JsonObject;
        }
        catch (JsonException)
        {
            return null;
        }

        return entry is null || Text(entry["type"]) != "assistant" || entry["isSidechain"] is JsonValue sidechain && sidechain.TryGetValue<bool>(out var isSidechain) && isSidechain
            ? null
            : entry;
    }

    private static ContextUsage? UsageOf(JsonObject? entry)
    {
        if (entry?["message"]?["usage"] is not JsonObject usage)
        {
            return null;
        }

        var total = Count(usage["input_tokens"]) + Count(usage["cache_read_input_tokens"]) + Count(usage["cache_creation_input_tokens"]);
        return total > 0 ? new ContextUsage(total, Text(entry["message"]?["model"])) : null;
    }

    private static int Count(JsonNode? node) => node is JsonValue value && value.TryGetValue<int>(out var count) ? count : 0;

    private static List<string> AssistantTexts(JsonObject? entry) =>
        entry?["message"]?["content"] is JsonArray content
            ? content.OfType<JsonObject>().Where(part => Text(part["type"]) == "text").Select(part => Text(part["text"])).Where(text => !string.IsNullOrEmpty(text)).Select(text => text!).ToList()
            : [];

    private static string? ScalarText(JsonNode? node) => node switch
    {
        null => null,
        JsonValue value when value.TryGetValue<string>(out var text) => text,
        JsonValue value => value.ToJsonString(),
        _ => node.ToJsonString(CompactOptions)
    };

    public static IReadOnlyList<string> TailLines(string path, int count, int maxBytes = MaxTailBytes)
    {
        using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        var length = stream.Length;
        var limit = length - Math.Min(length, maxBytes);
        var buffer = new byte[(int)Math.Min(ChunkSize, length - limit)];
        var filled = 0;
        var position = length;
        var newlines = 0;
        while (position > limit && newlines <= count)
        {
            var size = (int)Math.Min(ChunkSize, position - limit);
            if (filled + size > buffer.Length)
            {
                var grown = new byte[Math.Max(buffer.Length * 2, filled + size)];
                Buffer.BlockCopy(buffer, buffer.Length - filled, grown, grown.Length - filled, filled);
                buffer = grown;
            }

            position -= size;
            stream.Position = position;
            var offset = buffer.Length - filled - size;
            stream.ReadExactly(buffer, offset, size);
            newlines += buffer.AsSpan(offset, size).Count((byte)'\n');
            filled += size;
        }

        var content = buffer.AsSpan(buffer.Length - filled, filled);
        var lines = new List<string>();
        if (content.Length == 0)
        {
            return lines;
        }

        var end = content[^1] == (byte)'\n' ? content.Length - 1 : content.Length;
        while (lines.Count < count)
        {
            var slice = content[..end];
            var index = slice.LastIndexOf((byte)'\n');
            if (index < 0 && position > 0)
            {
                break;
            }

            lines.Add(Encoding.UTF8.GetString(slice[(index + 1)..]).TrimEnd('\r'));
            if (index < 0)
            {
                break;
            }

            end = index;
        }

        lines.Reverse();
        return lines;
    }
}
