namespace Tily.Core.Shell;

public sealed record ShellPathsModel(IReadOnlyDictionary<string, string> Executables)
{
    public static readonly ShellPathsModel Empty = new(new Dictionary<string, string>());

    public static Dictionary<string, string> Cleaned(IEnumerable<KeyValuePair<string, string>> executables) =>
        executables
            .Where(pair => !string.IsNullOrWhiteSpace(pair.Value))
            .ToDictionary(pair => pair.Key, pair => pair.Value.Trim(), StringComparer.OrdinalIgnoreCase);

    public string? ExecutableFor(string shellId) =>
        Executables.TryGetValue(shellId, out var executable) && !string.IsNullOrWhiteSpace(executable) ? executable : null;
}
