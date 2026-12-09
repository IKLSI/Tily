using System.Collections;
using System.Text.Json;
using Tily.Core.Json;
using Tily.Core.Session;

namespace Tily.Core.Terminal;

public static class TerminalBaseEnvironment
{
    public const string Variable = "TILY_TERMINAL_ENVIRONMENT";

    private const string TilyPrefix = "TILY_";

    private static readonly Lazy<IReadOnlyDictionary<string, string>> Current = new(Read);

    public static IReadOnlyDictionary<string, string> Get() => Current.Value;

    public static IReadOnlyDictionary<string, string> Resolve(string? launchEnvironment, IDictionary processEnvironment)
    {
        var process = FromProcess(processEnvironment);
        var environment = Parse(launchEnvironment) ?? process;
        foreach (var (key, value) in process.Where(pair => pair.Key.StartsWith(TilyPrefix, StringComparison.Ordinal)))
        {
            environment[key] = value;
        }

        environment.Remove(Variable);
        return environment;
    }

    private static Dictionary<string, string> FromProcess(IDictionary processEnvironment)
    {
        var environment = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (DictionaryEntry entry in processEnvironment)
        {
            environment[(string)entry.Key] = (string?)entry.Value ?? string.Empty;
        }

        return environment;
    }

    private static IReadOnlyDictionary<string, string> Read() =>
        Resolve(Environment.GetEnvironmentVariable(Variable), Environment.GetEnvironmentVariables());

    private static Dictionary<string, string>? Parse(string? launchEnvironment)
    {
        if (string.IsNullOrEmpty(launchEnvironment))
        {
            return null;
        }

        try
        {
            var parsed = JsonSerializer.Deserialize(launchEnvironment, SessionRepository.JsonOptions.TypeInfo<Dictionary<string, string>>());
            return parsed is null ? null : new Dictionary<string, string>(parsed, StringComparer.Ordinal);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
