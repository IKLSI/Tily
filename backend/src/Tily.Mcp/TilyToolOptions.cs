using ModelContextProtocol.Server;

namespace Tily.Mcp;

internal static class TilyToolOptions
{
    public const string PaneDescription = "Identifiant du pane, donné par tily_layout.";

    public static McpServerToolCreateOptions Of(string name, string title, string description, bool readOnly = false, bool idempotent = false, bool destructive = false, bool openWorld = false) => new()
    {
        Name = name,
        Title = title,
        Description = description,
        ReadOnly = readOnly,
        Idempotent = idempotent,
        Destructive = destructive,
        OpenWorld = openWorld
    };
}
