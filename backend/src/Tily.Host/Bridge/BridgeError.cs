namespace Tily.Host.Bridge;

public static class BridgeError
{
    public static object Of(string? message, string? pane = null) => new { type = "error", pane, message };
}
