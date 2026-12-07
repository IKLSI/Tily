namespace Tily.Host.Bridge;

public sealed class TextSaveCommandModel
{
    public Dictionary<string, string>? Text { get; init; }
    public string[]? Keep { get; init; }
}
