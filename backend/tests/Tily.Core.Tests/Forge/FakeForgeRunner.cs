using Tily.Core.Forge;

namespace Tily.Core.Tests.Forge;

internal sealed class FakeForgeRunner(Func<IReadOnlyList<string>, ForgeOutputModel> answer) : IForgeCommandRunner
{
    public List<(ForgeKind Kind, IReadOnlyList<string> Arguments)> Calls { get; } = [];

    public List<string?> Inputs { get; } = [];

    public static FakeForgeRunner Answering(string output) => new(_ => new ForgeOutputModel(0, output, string.Empty));

    public ForgeOutputModel Run(ForgeKind kind, string directory, IReadOnlyList<string> arguments, string? input = null)
    {
        lock (Calls)
        {
            Calls.Add((kind, arguments));
            Inputs.Add(input);
        }

        return answer(arguments);
    }

    public string? InputOf(string path, string method) =>
        Inputs[Calls.FindIndex(call => call.Arguments.Count > 5 && call.Arguments[3] == path && call.Arguments[5] == method)];
}
