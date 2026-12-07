namespace Tily.Core.Mcp;

public static class McpExecutable
{
    public const string Name = "tily-mcp";

    public static string DefaultPath() => Path.Combine(AppContext.BaseDirectory, Name);

    public static bool IsCommand(string command) => Path.GetFileName(command).Equals(Name, StringComparison.OrdinalIgnoreCase);
}
